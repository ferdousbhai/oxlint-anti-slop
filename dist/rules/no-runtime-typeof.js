import { resolveVariable } from "../shared/scope.js";
const RUNTIME_ENVIRONMENT_GLOBALS = new Set([
    "Bun",
    "Deno",
    "WorkerGlobalScope",
    "document",
    "globalThis",
    "navigator",
    "process",
    "self",
    "window",
]);
function isRuntimeFunction(node) {
    return (node.type === "ArrowFunctionExpression" ||
        node.type === "FunctionDeclaration" ||
        node.type === "FunctionExpression");
}
function isInsideTypeGuard(node) {
    let current = node.parent;
    while (current !== null && current.type !== "Program") {
        if (isRuntimeFunction(current)) {
            return current.returnType?.typeAnnotation.type === "TSTypePredicate";
        }
        current = current.parent;
    }
    return false;
}
export const noRuntimeTypeofRule = {
    meta: {
        type: "problem",
        docs: {
            description: "Disallow runtime typeof checks on application values; allow unshadowed JS runtime environment presence probes.",
        },
        messages: {
            runtimeTypeof: "A `typeof` check narrows a representation without establishing its contract. Parse input at its I/O boundary, then branch on the domain value.",
        },
        schema: [
            {
                type: "object",
                properties: {
                    allowInTypeGuards: { type: "boolean" },
                },
                additionalProperties: false,
            },
        ],
        defaultOptions: [{ allowInTypeGuards: false }],
    },
    createOnce(context) {
        return {
            UnaryExpression(node) {
                if (node.operator !== "typeof")
                    return;
                if (node.argument.type === "Identifier" &&
                    RUNTIME_ENVIRONMENT_GLOBALS.has(node.argument.name)) {
                    const variable = resolveVariable(context.sourceCode, node.argument);
                    if (context.sourceCode.isGlobalReference(node.argument) ||
                        variable === null ||
                        variable.defs.length === 0) {
                        return;
                    }
                }
                const option = context.options?.[0];
                const allowInTypeGuards = typeof option === "object" &&
                    option !== null &&
                    !Array.isArray(option) &&
                    option.allowInTypeGuards === true;
                if (!allowInTypeGuards || !isInsideTypeGuard(node)) {
                    context.report({ node, messageId: "runtimeTypeof" });
                }
            },
        };
    },
};
