let currentMenu = [];
let currentOrder = [];

// Initialize customer dashboard
document.addEventListener('DOMContentLoaded', function() {
    loadMenuCategories();
    setMinReservationDate();
});

// Load menu categories for preview
async function loadMenuCategories() {
    try {
        const menuItems = await apiCall('/menu');
        currentMenu = menuItems;
        
        const categories = [...new Set(menuItems.map(item => item.category))];
        const categoryGrid = document.getElementById('categoryGrid');
        
        const categoryIcons = {
            'Appetizer': 'fas fa-seedling',
            'Main Course': 'fas fa-drumstick-bite',
            'Dessert': 'fas fa-ice-cream',
            'Beverages': 'fas fa-coffee'
        };
        
        categoryGrid.innerHTML = categories.map(category => `
            <div class="category-card">
                <i class="${categoryIcons[category] || 'fas fa-utensils'}"></i>
                <h3>${category}</h3>
                <p>${menuItems.filter(item => item.category === category).length} items</p>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Failed to load menu categories:', error);
    }
}

// Show menu modal
function showMenu() {
    document.getElementById('menuModal').style.display = 'block';
    loadFullMenu();
}

// Load full menu in modal
function loadFullMenu() {
    const menuGrid = document.getElementById('menuGrid');
    displayMenuItems(currentMenu);
}

// Display menu items (without prices for customers)
function displayMenuItems(items) {
    const menuGrid = document.getElementById('menuGrid');
    
    menuGrid.innerHTML = items.map(item => `
        <div class="menu-item" data-category="${item.category}">
            <h4>${item.item_name}</h4>
            <p class="description">${item.description || 'Delicious and freshly prepared'}</p>
        </div>
    `).join('');
}

// Filter menu by category
function filterMenu(category) {
    // Update active filter button
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    let filteredItems = currentMenu;
    if (category !== 'all') {
        filteredItems = currentMenu.filter(item => item.category === category);
    }
    
    displayMenuItems(filteredItems);
}

// Show reservation modal
function showReservation() {
    document.getElementById('reservationModal').style.display = 'block';
}

// Close modal
function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

// Set minimum date for reservation (today)
function setMinReservationDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('reservationDate').min = today;
}

// Submit reservation
async function submitReservation(event) {
    event.preventDefault();
    
    const formData = {
        name: document.getElementById('customerName').value,
        phone: document.getElementById('customerPhone').value,
        email: document.getElementById('customerEmail').value,
        guests: parseInt(document.getElementById('guests').value),
        date: document.getElementById('reservationDate').value,
        time: document.getElementById('reservationTime').value
    };
    
    try {
        const response = await apiCall('/reservations', {
            method: 'POST',
            body: JSON.stringify(formData)
        });
        
        if (response.success) {
            alert(`Reservation confirmed! Table ${response.tableId} has been reserved for you.`);
            closeModal('reservationModal');
            document.getElementById('reservationForm').reset();
        } else {
            alert('Reservation failed. Please try again.');
        }
    } catch (error) {
        alert('Failed to make reservation. Please try again.');
        console.error('Reservation error:', error);
    }
}

// Close modal when clicking outside
window.onclick = function(event) {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });
}
