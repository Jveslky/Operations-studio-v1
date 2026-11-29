(function () {
    'use strict';
    // Delegated handling includes fields added later by estimate/payment dialogs.
    // Keep native number inputs so required/min/max/step validation is unchanged.
    function editableNumber(target) {
        return target?.matches?.('input[type="number"]') && !target.disabled && !target.readOnly ? target : null;
    }
    function selectValue(event) {
        const input = editableNumber(event.target);
        if (input) input.select();
    }
    document.addEventListener('focusin', selectValue);
    document.addEventListener('click', selectValue);
    document.addEventListener('keydown', function (event) {
        if (editableNumber(event.target) && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) event.preventDefault();
    });
    document.addEventListener('wheel', function (event) {
        const input = editableNumber(event.target);
        if (input && document.activeElement === input && event.deltaY !== 0) event.preventDefault();
    }, {capture: true, passive: false});
})();
