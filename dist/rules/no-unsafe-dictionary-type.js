import { classifyUnsafeDictionary, classifyUnsafeDictionaryValue, createTypeEnvironment, } from "../shared/dictionary-types.js";
import { shadowedTypeNames } from "../shared/shadowed-type-names.js";
import { typeReferenceName } from "../shared/type-nodes.js";
const typeNodeKinds = new Set([
    "JSDocNonNullableType",
    "JSDocNullableType",
    "JSDocUnknownType",
    "TSAnyKeyword",
    "TSArrayType",
    "TSBigIntKeyword",
    "TSBooleanKeyword",
    "TSConditionalType",
    "TSConstructorType",
    "TSFunctionType",
    "TSImportType",
    "TSIndexedAccessType",
    "TSInferType",
    "TSIntersectionType",
    "TSIntrinsicKeyword",
    "TSLiteralType",
    "TSMappedType",
    "TSNamedTupleMember",
    "TSNeverKeyword",
    "TSNullKeyword",
    "TSNumberKeyword",
    "TSObjectKeyword",
    "TSParenthesizedType",
    "TSStringKeyword",
    "TSSymbolKeyword",
    "TSTemplateLiteralType",
    "TSThisType",
    "TSTupleType",
    "TSTypeLiteral",
    "TSTypeOperator",
    "TSTypePredicate",
    "TSTypeQuery",
    "TSTypeReference",
    "TSUndefinedKeyword",
    "TSUnionType",
    "TSUnknownKeyword",
    "TSVoidKeyword",
]);
function isTypeNode(node) {
    return typeNodeKinds.has(node.type);
}
function isInsideTypeAliasDeclaration(node) {
    let current = node.parent;
    while (current !== null && current.type !== "Program") {
        if (current.type === "TSTypeAliasDeclaration")
            return true;
        current = current.parent;
    }
    return false;
}
function isPlainAliasConsumerUse(node, environment) {
    if (node.type !== "TSTypeReference" || node.typeArguments?.params.length)
        return false;
    const name = typeReferenceName(node);
    return name !== null && environment.aliases.has(name) && !isInsideTypeAliasDeclaration(node);
}
function shouldReportType(node, environment, shadowedNames) {
    if (isPlainAliasConsumerUse(node, environment))
        return false;
    if (classifyUnsafeDictionary(node, environment, shadowedNames) === null)
        return false;
    let current = node.parent;
    while (current !== null && current.type !== "Program") {
        if (isTypeNode(current) &&
            classifyUnsafeDictionary(current, environment, shadowedNames) !== null) {
            return false;
        }
        current = current.parent;
    }
    return true;
}
export const noUnsafeDictionaryTypeRule = {
    meta: {
        type: "problem",
        docs: {
            description: "Disallow object-dictionary contracts whose direct value type is unknown, any, object, {}, or a union/alias containing one of those escape hatches.",
        },
        messages: {
            unsafeDictionary: "This dictionary's {{value}} value type gives callers no concrete value contract. Use an owner/schema-derived value type; parse external payloads before insertion.",
        },
    },
    createOnce(context) {
        let environment = null;
        const report = (node, value) => {
            context.report({ node, messageId: "unsafeDictionary", data: { value } });
        };
        const reportIfUnsafe = (node) => {
            if (environment === null)
                return;
            const shadowedNames = shadowedTypeNames(node, context.sourceCode.visitorKeys);
            if (!shouldReportType(node, environment, shadowedNames))
                return;
            const unsafe = classifyUnsafeDictionary(node, environment, shadowedNames);
            if (unsafe === null)
                return;
            report(node, unsafe);
        };
        return {
            Program(node) {
                environment = createTypeEnvironment(node);
            },
            TSTypeReference: reportIfUnsafe,
            TSTypeLiteral: reportIfUnsafe,
            TSMappedType: reportIfUnsafe,
            TSIndexSignature(node) {
                if (environment === null ||
                    node.typeAnnotation === null ||
                    node.parent.type === "TSTypeLiteral")
                    return;
                const unsafe = classifyUnsafeDictionaryValue(node.typeAnnotation.typeAnnotation, environment, shadowedTypeNames(node, context.sourceCode.visitorKeys));
                if (unsafe !== null)
                    report(node, unsafe);
            },
        };
    },
};
