import { parameterAnnotation, } from "../shared/function-parameters.js";
function parameterName(parameter, sourceText) {
    if (parameter.type === "TSParameterProperty") {
        return parameterName(parameter.parameter, sourceText);
    }
    if (parameter.type === "AssignmentPattern") {
        return parameterName(parameter.left, sourceText);
    }
    if (parameter.type === "RestElement") {
        return parameterName(parameter.argument, sourceText);
    }
    return parameter.type === "Identifier"
        ? parameter.name
        : sourceText.replace(/\s*:\s*unknown\s*$/u, "");
}
export const noUnknownParametersRule = {
    meta: {
        type: "problem",
        docs: {
            description: "Disallow explicitly unknown function parameters except `cause` and TypeScript type-guard predicates; decode unknown input at its I/O boundary instead.",
        },
        messages: {
            unknownParameter: "Parameter `{{parameter}}` leaves input unparsed. Accept a named domain type; run the expected schema or parser at the I/O boundary before calling this function.",
        },
    },
    createOnce(context) {
        const checkParameters = (node) => {
            if ("returnType" in node && node.returnType?.typeAnnotation.type === "TSTypePredicate") {
                return;
            }
            for (const parameter of node.params) {
                const annotation = parameterAnnotation(parameter);
                if (annotation?.typeAnnotation.type !== "TSUnknownKeyword")
                    continue;
                const name = parameterName(parameter, context.sourceCode.getText(parameter));
                if (name === "cause")
                    continue;
                context.report({
                    node: annotation.typeAnnotation,
                    messageId: "unknownParameter",
                    data: { parameter: name },
                });
            }
        };
        return {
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
