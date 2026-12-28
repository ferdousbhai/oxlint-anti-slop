import { parameterAnnotation, } from "../shared/function-parameters.js";
import { shadowedTypeNames } from "../shared/shadowed-type-names.js";
function parameterName(parameter, sourceCode) {
    if (parameter.type === "TSParameterProperty") {
        return parameterName(parameter.parameter, sourceCode);
    }
    if (parameter.type === "AssignmentPattern") {
        return parameterName(parameter.left, sourceCode);
    }
    if (parameter.type === "RestElement") {
        return parameterName(parameter.argument, sourceCode);
    }
    return parameter.type === "Identifier"
        ? parameter.name
        : sourceCode.getText(parameter).replace(/\s*:\s*(?:object|Object)\s*$/u, "");
}
export const noObjectParametersRule = {
    meta: {
        type: "problem",
        docs: {
            description: "Disallow object and Object function parameters; inputs must use an owner-provided type and be parsed at their boundary.",
        },
        messages: {
            objectParameter: "Parameter `{{parameter}}` uses the broad `object` type. Accept a named owner type; parse external input at its boundary before calling this function.",
        },
    },
    createOnce(context) {
        const aliases = new Map();
        const shadowedTopLevel = new Set();
        const resolvesToObject = (type, shadowedAliases, visited = new Set()) => {
            if (type.type === "TSObjectKeyword")
                return true;
            if (type.type === "TSParenthesizedType")
                return resolvesToObject(type.typeAnnotation, shadowedAliases, visited);
            if (type.type === "TSUnionType") {
                return type.types.some((member) => resolvesToObject(member, shadowedAliases, visited));
            }
            if (type.type !== "TSTypeReference" ||
                type.typeName.type !== "Identifier" ||
                (type.typeArguments !== null &&
                    type.typeArguments !== undefined &&
                    type.typeArguments.params.length > 0) ||
                visited.has(type.typeName.name) ||
                shadowedAliases.has(type.typeName.name)) {
                return false;
            }
            const name = type.typeName.name;
            const alias = aliases.get(name);
            if (alias === undefined) {
                return name === "Object" && !shadowedTopLevel.has("Object");
            }
            const nextVisited = new Set(visited);
            nextVisited.add(name);
            return resolvesToObject(alias, shadowedAliases, nextVisited);
        };
        const checkParameters = (node) => {
            const shadowedAliases = shadowedTypeNames(node, context.sourceCode.visitorKeys);
            for (const parameter of node.params) {
                const annotation = parameterAnnotation(parameter);
                if (annotation === null || annotation === undefined)
                    continue;
                if (!resolvesToObject(annotation.typeAnnotation, shadowedAliases))
                    continue;
                context.report({
                    node: annotation.typeAnnotation,
                    messageId: "objectParameter",
                    data: { parameter: parameterName(parameter, context.sourceCode) },
                });
            }
        };
        return {
            Program(node) {
                aliases.clear();
                shadowedTopLevel.clear();
                for (const statement of node.body) {
                    const declaration = statement.type === "ExportNamedDeclaration" ||
                        statement.type === "ExportDefaultDeclaration"
                        ? statement.declaration
                        : statement;
                    if (declaration?.type === "ImportDeclaration") {
                        for (const specifier of declaration.specifiers) {
                            shadowedTopLevel.add(specifier.local.name);
                        }
                        continue;
                    }
                    if (declaration?.type === "TSTypeAliasDeclaration") {
                        if (declaration.typeParameters === null || declaration.typeParameters === undefined) {
                            aliases.set(declaration.id.name, declaration.typeAnnotation);
                        }
                        else {
                            shadowedTopLevel.add(declaration.id.name);
                        }
                        continue;
                    }
                    if ((declaration?.type === "TSInterfaceDeclaration" ||
                        declaration?.type === "TSEnumDeclaration" ||
                        declaration?.type === "ClassDeclaration" ||
                        declaration?.type === "FunctionDeclaration") &&
                        declaration.id !== null) {
                        shadowedTopLevel.add(declaration.id.name);
                    }
                }
            },
            ArrowFunctionExpression: checkParameters,
            FunctionDeclaration: checkParameters,
            FunctionExpression: checkParameters,
            TSCallSignatureDeclaration: checkParameters,
            TSConstructSignatureDeclaration: checkParameters,
            TSConstructorType: checkParameters,
            TSDeclareFunction: checkParameters,
            TSEmptyBodyFunctionExpression: checkParameters,
            TSFunctionType: checkParameters,
            TSMethodSignature: checkParameters,
        };
    },
};
