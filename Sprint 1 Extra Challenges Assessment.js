// ── STATE MANAGEMENT ──
// Single source of truth containing the persistent column data attributes
let columnsData = [
    { id: "col-1", title: "To Do", color: "#ffffff" },
    { id: "col-2", title: "In Progress", color: "#ffffff" },
    { id: "col-3", title: "Review", color: "#ffffff" }
];

// Tracks editing visibility states per column index
let editingStates = {};

// Reference pointers to major container UI tags
const gridContainer = document.getElementById('grid-container');
const columnCountInput = document.getElementById('column-count-input');
const btnMinus = document.getElementById('btn-minus');
const btnPlus = document.getElementById('btn-plus');

// ── INITIALIZATION ──
function init() {
    setupGlobalEventListeners();
    renderGrid();
}

// ── RENDER PIPELINE ──
function renderGrid() {
    // 1. Sync the CSS grid layout definition variable with the array length
    const currentCount = columnsData.length;
    gridContainer.style.setProperty('--grid-columns', currentCount);
    columnCountInput.value = currentCount;

    // 2. Wipe the existing DOM elements clean inside the container
    gridContainer.innerHTML = '';

    // 3. Rebuild the columns loop-by-loop based on current array positions
    columnsData.forEach((col, index) => {
        const colElement = createColumnDOMElement(col, index);
        gridContainer.appendChild(colElement);
    });
}

// ── DOM BUILDER FACTORY ──
function createColumnDOMElement(col, index) {
    const colDiv = document.createElement('div');
    colDiv.className = 'grid-column';
    colDiv.setAttribute('draggable', 'true');
    colDiv.setAttribute('data-id', col.id);
    colDiv.setAttribute('data-index', index);

    // CRITICAL: Directly binding the stored color state to the div wrapper inline CSS property
    colDiv.style.backgroundColor = col.color;

    // Build the Column Header Layer
    const headerDiv = document.createElement('div');
    headerDiv.className = 'column-header';
    
    const titleText = document.createElement('h3');
    titleText.textContent = col.title || `Column ${index + 1}`;
    
    const editBtn = document.createElement('button');
    editBtn.className = 'btn-edit';
    editBtn.textContent = '⚙️';
    editBtn.addEventListener('click', () => toggleEditPanel(index));

    headerDiv.appendChild(titleText);
    headerDiv.appendChild(editBtn);
    colDiv.appendChild(headerDiv);

    // Build & Inject the Edit Panel Configuration Form (Conditional Render)
    if (editingStates[index]) {
        const editPanel = document.createElement('div');
        editPanel.className = 'edit-panel';

        // Title Box Control
        const titleLabel = document.createElement('label');
        titleLabel.textContent = 'Rename Title:';
        const titleInput = document.createElement('input');
        titleInput.type = 'text';
        titleInput.value = col.title;
        titleInput.addEventListener('input', (e) => {
            columnsData[index].title = e.target.value;
            titleText.textContent = e.target.value || `Column ${index + 1}`;
        });

        // Color Input Field Control (Direct CSS Modification)
        const colorLabel = document.createElement('label');
        colorLabel.textContent = 'Background CSS Color (Hex/Text):';
        const colorInput = document.createElement('input');
        colorInput.type = 'text';
        colorInput.placeholder = '#ffffff or skyblue';
        colorInput.value = col.color;
        colorInput.addEventListener('input', (e) => {
            const val = e.target.value;
            columnsData[index].color = val;
            colDiv.style.backgroundColor = val; // Live CSS update loop
        });

        // Palette Preset Selector Control 
        const paletteLabel = document.createElement('label');
        paletteLabel.textContent = 'Or select a quick color preset:';
        const paletteSelect = document.createElement('select');
        const options = [
            { text: 'Default White', value: '#ffffff' },
            { text: 'Midnight Slate', value: '#cbd5e1' },
            { text: 'Soft Emerald', value: '#d1fae5' },
            { text: 'Soft Blue', value: '#e0f2fe' }
        ];
        options.forEach(opt => {
            const el = document.createElement('option');
            el.value = opt.value;
            el.textContent = opt.text;
            if(col.color === opt.value) el.selected = true;
            paletteSelect.appendChild(el);
        });
        paletteSelect.addEventListener('change', (e) => {
            const val = e.target.value;
            columnsData[index].color = val;
            colorInput.value = val;
            colDiv.style.backgroundColor = val;
        });

        // Numerical Index Reordering Control Box
        const orderLabel = document.createElement('label');
        orderLabel.textContent = 'Move to Index Position:';
        const orderInput = document.createElement('input');
        orderInput.type = 'number';
        orderInput.min = '0';
        orderInput.max = columnsData.length - 1;
        orderInput.value = index;
        orderInput.addEventListener('change', (e) => {
            let targetIdx = parseInt(e.target.value);
            if (isNaN(targetIdx)) return;
            moveColumnToIndex(index, targetIdx);
        });

        // Package and attach all nested components inside the main column card view
        editPanel.appendChild(titleLabel);
        editPanel.appendChild(titleInput);
        editPanel.appendChild(colorLabel);
        editPanel.appendChild(colorInput);
        editPanel.appendChild(paletteLabel);
        editPanel.appendChild(paletteSelect);
        editPanel.appendChild(orderLabel);
        editPanel.appendChild(orderInput);
        colDiv.appendChild(editPanel);
    }

    // Attach Drag and Drop Event listeners to hook up the element to native browser tracking
    setupDragAndDropEvents(colDiv);

    return colDiv;
}

// ── MUTATION FUNCTIONS ──
function toggleEditPanel(index) {
    editingStates[index] = !editingStates[index];
    renderGrid();
}

function updateColumnCount(targetCount) {
    if (targetCount < 1 || targetCount > 12) return; // Guard rails

    const currentCount = columnsData.length;
    if (targetCount > currentCount) {
        // Add new columns
        for (let i = currentCount; i < targetCount; i++) {
            columnsData.push({
                id: `col-${Date.now()}-${i}`,
                title: `Column ${i + 1}`,
                color: '#ffffff'
            });
        }
    } else if (targetCount < currentCount) {
        // Drop items off the end of the array slice
        columnsData = columnsData.slice(0, targetCount);
    }
    
    // Wipe edit UI panels out to avoid broken map indicators on index count updates
    editingStates = {};
    renderGrid();
}

function moveColumnToIndex(fromIdx, toIdx) {
    if (toIdx < 0 || toIdx >= columnsData.length || fromIdx === toIdx) return;
    
    // Remove item from source index position
    const targetElement = columnsData.splice(fromIdx, 1)[0];
    // Inject item into destination array slot
    columnsData.splice(toIdx, 0, targetElement);
    
    // Wipe editing windows clear and repaint the columns matrix
    editingStates = {};
    renderGrid();
}

// ── EVENT REGISTRATION ──
function setupGlobalEventListeners() {
    btnPlus.addEventListener('click', () => updateColumnCount(columnsData.length + 1));
    btnMinus.addEventListener('click', () => updateColumnCount(columnsData.length - 1));
    
    columnCountInput.addEventListener('change', (e) => {
        const val = parseInt(e.target.value) || 1;
        updateColumnCount(val);
    });
}

// ── HTML5 DRAG AND DROP UTILITIES ──
let draggedItemIndex = null;

function setupDragAndDropEvents(elem) {
    elem.addEventListener('dragstart', (e) => {
        draggedItemIndex = parseInt(elem.getAttribute('data-index'));
        elem.classList.add('dragging');
    });

    elem.addEventListener('dragend', () => {
        elem.classList.remove('dragging');
        draggedItemIndex = null;
    });

    elem.addEventListener('dragover', (e) => {
        e.preventDefault(); // Mandated by native framework specifications to unlock target drops
    });

    elem.addEventListener('drop', (e) => {
        e.preventDefault();
        const dropTargetIndex = parseInt(elem.getAttribute('data-index'));
        if (draggedItemIndex !== null && draggedItemIndex !== dropTargetIndex) {
            moveColumnToIndex(draggedItemIndex, dropTargetIndex);
        }
    });
}

// Ignite the pipeline when document script references clear
init();