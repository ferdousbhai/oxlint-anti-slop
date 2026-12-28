const DISABLE_DIRECTIVE = /^\s*(?:oxlint|eslint)-disable(?:-next-line|-line)?(?:\s+([\s\S]*)|\s*$)/u;
function isDisableDirective(comment) {
    return DISABLE_DIRECTIVE.test(comment.value);
}
function hasPrecedingExplanation(comments, index, target) {
    const targetLine = target.loc?.start.line;
    if (targetLine === undefined)
        return false;
    for (let i = index - 1; i >= 0; i -= 1) {
        const prev = comments[i];
        const prevEndLine = prev?.loc?.end.line;
        if (prev === undefined || prevEndLine === undefined)
            continue;
        if (prevEndLine < targetLine - 1)
            return false;
        if (prevEndLine === targetLine - 1 && !isDisableDirective(prev) && prev.value.trim().length >= 3) {
            return true;
        }
    }
    return false;
}
export const requireDisableCommentReasonRule = {
    meta: {
        type: "problem",
        docs: {
            description: "Require lint disable comments to name specific rules and include an explanation.",
        },
        messages: {
            blanketDisable: "Blanket lint disable comments hide unrelated bugs. Name the exact rule(s) to disable and explain why with `-- <reason>`.",
            missingReason: "Explain why this lint disable is required using `-- <reason>` or an explanatory comment on the line immediately above it.",
        },
    },
    createOnce(context) {
        return {
            Program() {
                const comments = context.sourceCode.getAllComments();
                for (let i = 0; i < comments.length; i += 1) {
                    const comment = comments[i];
                    if (comment === undefined)
                        continue;
                    const match = DISABLE_DIRECTIVE.exec(comment.value);
                    if (match === null)
                        continue;
                    const rest = (match[1] ?? "").trim();
                    const reasonIndex = rest.indexOf("--");
                    const ruleList = (reasonIndex === -1 ? rest : rest.slice(0, reasonIndex)).trim();
                    if (ruleList.length === 0) {
                        context.report({ node: comment, messageId: "blanketDisable" });
                        continue;
                    }
                    const inlineReason = reasonIndex === -1 ? "" : rest.slice(reasonIndex + 2).trim();
                    if (inlineReason.length >= 3)
                        continue;
                    if (hasPrecedingExplanation(comments, i, comment))
                        continue;
                    context.report({ node: comment, messageId: "missingReason" });
                }
            },
        };
    },
};
