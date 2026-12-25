import { isConstAssertion } from "../shared/type-nodes.js";
const SAFETY_COMMENT = /\bSAFETY\s*:/u;
// The walk must stop at the statement list holding the assertion's own statement:
// climbing further would let one comment above a function justify every assertion
// inside it.
const statementListContainers = new Set([
    "BlockStatement",
    "ClassBody",
    "Program",
    "StaticBlock",
    "SwitchCase",
    "TSModuleBlock",
]);
function hasSafetyComment(sourceCode, node) {
    const hasSafetyCommentBefore = (target) => sourceCode
        .getCommentsBefore(target)
        .some((comment) => comment.end <= node.start && SAFETY_COMMENT.test(comment.value));
    let current = node;
    while (true) {
        if (hasSafetyCommentBefore(current))
            return true;
        const parent = current.parent;
        if (parent === null || statementListContainers.has(parent.type))
            return false;
        current = parent;
    }
}
export const requireSafetyCommentForTypeAssertionRule = {
    meta: {
        type: "problem",
        docs: {
            description: "Require a nearby SAFETY comment for every TypeScript type assertion except const assertions.",
        },
        messages: {
            missingSafetyComment: "This type assertion has no `SAFETY:` justification. State the checked invariant immediately before the assertion or its containing statement.",
        },
    },
    createOnce(context) {
        const checkAssertion = (node) => {
            if (isConstAssertion(node) || hasSafetyComment(context.sourceCode, node))
                return;
            context.report({ node, messageId: "missingSafetyComment" });
        };
        return {
            TSAsExpression: checkAssertion,
            TSTypeAssertion: checkAssertion,
        };
    },
};
