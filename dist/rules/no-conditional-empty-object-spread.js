import { unwrapParentheses } from "../shared/type-nodes.js";
function isEmptyObjectExpression(node) {
    const unwrapped = unwrapParentheses(node);
    return unwrapped.type === "ObjectExpression" && unwrapped.properties.length === 0;
}
function isConditionalEmptyObjectSpread(node) {
    const conditional = unwrapParentheses(node);
    return (conditional.type === "ConditionalExpression" &&
        (isEmptyObjectExpression(conditional.consequent) ||
            isEmptyObjectExpression(conditional.alternate)));
}
export const noConditionalEmptyObjectSpreadRule = {
    meta: {
        type: "suggestion",
        docs: {
            description: "Disallow object spreads that conditionally spread an empty object to omit fields.",
        },
        messages: {
            avoid: "This conditional spread hides property omission behind an empty object. Build the object in separate statements and add the property only when present.",
        },
    },
    createOnce(context) {
        return {
            SpreadElement(node) {
                if (node.parent.type !== "ObjectExpression")
                    return;
                if (isConditionalEmptyObjectSpread(node.argument)) {
                    context.report({ node, messageId: "avoid" });
                }
            },
        };
    },
};
