export const noSilentCatchRule = {
    meta: {
        type: "problem",
        docs: {
            description: "Disallow empty catch blocks that silently swallow errors without an explicit explanatory comment.",
        },
        messages: {
            silentCatch: "This empty `catch` block silently swallows errors. Handle, log, or rethrow the error, or add a comment inside the block explaining why ignoring it is safe.",
        },
    },
    createOnce(context) {
        return {
            CatchClause(node) {
                if (node.body.body.some((statement) => statement.type !== "EmptyStatement"))
                    return;
                if (context.sourceCode.getCommentsInside(node.body).some((c) => c.value.trim().length > 0)) {
                    return;
                }
                context.report({ node, messageId: "silentCatch" });
            },
        };
    },
};
