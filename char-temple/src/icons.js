// Stroke icons stay inline in the single-file sandbox template.
const paths = {
    preset: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7 7h.01M12 12h.01M17 17h.01" stroke-width="3.4"/>',
    keyword: '<path d="m3 20 5-1L20 7l-4-4L4 15zM13 6l5 5"/>',
    undo: '<path d="m8 4-5 5 5 5M4 9h10a6 6 0 0 1 0 12"/>',
    choose: '<path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    submit: '<path d="m4 13 5 5L21 6"/>',
};

export function addIcon(button, name) {
    button.insertAdjacentHTML(
        "afterbegin",
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            paths[name] +
            "</svg>",
    );
}
