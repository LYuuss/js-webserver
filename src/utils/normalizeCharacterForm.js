function normalizeCharacterForm(body) {
    const data = { ...body };

    const numericFields = [
        'strength',
        'beauty',
        'politics',
        'vitality'
    ];

    const relationFields = [
        'parent_subs',
        'sibling_subs',
        'love_subs',
        'hate_subs',
        'tutelary_deity_subs'
    ];

    data.is_deity = data.is_deity === 'true';

    for (const field of numericFields) {
        data[field] = Number(data[field]);
    }

    for (const field of relationFields) {
        const value = data[field];

        data[field] = value === undefined
            ? []
            : Array.isArray(value)
                ? value
                : [value];
    }

    return data;
}

export { normalizeCharacterForm };

