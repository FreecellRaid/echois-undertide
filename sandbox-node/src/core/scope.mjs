// Missing rules keep the original PC default and explicit overview grants.
export function visibleNames({ pcs, rendered }, rule, overview = false) {
    if (rule?.mode === 'all' || (!rule && overview)) return [...rendered];
    const allowed = rule?.mode === 'pc' || !rule ? pcs : rule.names;
    return rendered.filter((n) => allowed.includes(n));
}

export function changeRule(config, viewer, mode, names = []) {
    config.viewers = config.viewers.filter((r) => r.viewer !== viewer);
    if (mode === 'default') return;
    const rule =
        mode === 'custom' ? { viewer, names: [...new Set([viewer, ...names])] } : { viewer, mode };
    config.viewers.push(rule);
}
