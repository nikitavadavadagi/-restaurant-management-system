// manager.js(frontend)

let currentEmployee = null;

// Initialize manager dashboard
document.addEventListener('DOMContentLoaded', function () {
  // Check if user is logged in as manager
  const employee = JSON.parse(localStorage.getItem('employee') || '{}');
  if (!employee.id || employee.role !== 'manager') {
    window.location.href = 'employee-login.html';
    return;
  }

  currentEmployee = employee;
  document.getElementById('managerName').textContent = employee.name;

  // Load dashboard data
  loadDashboardData();
  updateDateTime();
  setInterval(updateDateTime, 60000); // Update every minute
  loadEmployees();
});

// Show specific section
function showSection(sectionId) {
  // Hide all sections
  document.querySelectorAll('.content-section').forEach(section => {
    section.classList.remove('active');
  });

  // Remove active class from all nav items
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
  });

  // Show selected section
  document.getElementById(sectionId).classList.add('active');

  // Add active class to clicked nav item
  event.target.classList.add('active');

  // Load section-specific data
  switch (sectionId) {
    case 'overview':
      loadDashboardData();
      break;
    case 'reservations':
      loadReservations();
      break;
    case 'menu-management':
      loadMenuManagement();
      break;
    case 'orders':
      loadOrders();
      break;
    case 'payments':
      loadPayments();
      break;

  }
}

// Load dashboard overview data
async function loadDashboardData() {
  try {
    const data = await apiCall('/dashboard');

    // Update stats
    document.getElementById('todayReservations').textContent = data.todayReservations;
    document.getElementById('activeOrders').textContent = data.activeOrders;
    document.getElementById('availableTables').textContent = data.availableTables;
    document.getElementById('todaySales').textContent = formatCurrency(data.todaySales);

    // Update sales chart (using Chart.js, for example)
    if (window.Chart) {
      const ctx = document.getElementById('salesChart').getContext('2d');
      if (window.salesChart) window.salesChart.destroy();
      window.salesChart = new Chart(ctx, {
        type: 'line',
        data: {
          labels: data.salesTrend.map(day => day.date),
          datasets: [{
            label: 'Sales (₹)',
            data: data.salesTrend.map(day => day.total),
            borderColor: '#ff6b35',
            backgroundColor: 'rgba(255, 107, 53, 0.1)',
            tension: 0.3
          }]
        },
        options: {
          responsive: true,
          plugins: {
            legend: { display: false }
          }
        }
      });
    }
  } catch (error) {
    alert('Failed to load dashboard data');
    console.error(error);
  }
}



// Load reservations with optional sorting
async function loadReservations(sort = 'desc') {
  try {
    const reservations = await apiCall(`/reservations?sort=${sort}`);
    const reservationsTable = document.getElementById('reservationsTable');
    reservationsTable.innerHTML = reservations.map(reservation => `
      <tr>
        <td>${reservation.res_id}</td>
        <td>${reservation.name}</td>
        <td>${reservation.phone}</td>
        <td>${reservation.guests}</td>
        <td>${formatDateTime(reservation.res_time)}</td>
        <td>Table ${reservation.table_no}</td>
        <td>
          <span class="status-badge status-${reservation.status}">${reservation.status}</span>
        </td>
        <td>
          <button class="action-btn" onclick="showEditReservation(${reservation.res_id})">Edit</button>
          <button class="action-btn cancel" onclick="deleteReservation(${reservation.res_id})">Delete</button>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    console.error('Failed to load reservations:', error);
  }
}

// Show edit reservation modal
async function showEditReservation(id) {
  try {
    const reservation = await apiCall(`/reservations/${id}`);
    document.getElementById('editReservationId').value = reservation.res_id;
    document.getElementById('editGuests').value = reservation.guests;
    const resDateTime = new Date(reservation.res_time);
    document.getElementById('editDate').value = resDateTime.toISOString().split('T')[0];
    document.getElementById('editTime').value = resDateTime.toTimeString().split(' ')[0].slice(0, 5);
    document.getElementById('editStatus').value = reservation.status;
    document.getElementById('editReservationModal').style.display = 'block';
  } catch (error) {
    console.error('Failed to load reservation for editing:', error);
  }
}

// Update reservation
async function updateReservation(event) {
  event.preventDefault();
  const id = document.getElementById('editReservationId').value;
  const data = {
    guests: parseInt(document.getElementById('editGuests').value),
    date: document.getElementById('editDate').value,
    time: document.getElementById('editTime').value,
    status: document.getElementById('editStatus').value
  };
  try {
    await apiCall(`/reservations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
    closeModal('editReservationModal');
    loadReservations();
  } catch (error) {
    console.error('Failed to update reservation:', error);
  }
}

// Delete reservation
async function deleteReservation(id) {
  if (!confirm('Are you sure you want to delete this reservation?')) return;
  try {
    await apiCall(`/reservations/${id}`, { method: 'DELETE' });
    loadReservations();
  } catch (error) {
    console.error('Failed to delete reservation:', error);
  }
}

// Close modal
function closeModal(modalId) {
  document.getElementById(modalId).style.display = 'none';
}

// Format date time
function formatDateTime(dateTime) {
  return new Date(dateTime).toLocaleString('en-IN');
}

// Add event listeners for forms
document.getElementById('editReservationForm').addEventListener('submit', updateReservation);

// Load reservations initially
loadReservations();


// Load menu management
async function loadMenuManagement() {
  // Use the manager endpoint to get all items
  const menuItems = await apiCall('/menu?all=true'); // or '/menu?all=true'
  const menuGrid = document.getElementById('menuManagementGrid');
  menuGrid.innerHTML = menuItems.map(item => `
    <div class="menu-management-item ${item.is_avail ? '' : 'disabled'}">
      <h4 style="color:#ff6b35;">${item.item_name}</h4>
      <div class="price" style="color:#28a745; font-weight:bold;">₹${item.price}</div>
      <div class="category">${item.category}</div>
      <div class="description">${item.description}</div>
      <div class="item-actions">
        <button class="edit-btn" onclick="showEditMenuItem(${item.item_id})">Edit</button>
        <button class="delete-btn" onclick="deleteMenuItem(${item.item_id})">Delete</button>
        <button class="toggle-btn" onclick="toggleMenuItemAvailability(${item.item_id}, ${item.is_avail})">
          ${item.is_avail ? 'Disable' : 'Enable'}
        </button>
      </div>
    </div>
  `).join('');
}




async function showEditMenuItem(itemId) {
  try {
    // Fetch the menu item details
    const item = await apiCall(`/menu/${itemId}`);

    // Populate the edit modal fields
    document.getElementById('editMenuItemId').value = item.item_id;
    document.getElementById('editItemName').value = item.item_name;
    document.getElementById('editItemPrice').value = item.price;
    document.getElementById('editItemCategory').value = item.category;
    document.getElementById('editItemDescription').value = item.description;
    document.getElementById('editItemImageUrl').value = item.image_url || '';
    document.getElementById('editItemAvailable').checked = item.is_avail;

    // Show the edit modal
    document.getElementById('editMenuItemModal').style.display = 'block';
  } catch (error) {
    console.error('Failed to load menu item:', error);
    alert('Failed to load menu item for editing');
  }
}

document.getElementById('editMenuItemForm').addEventListener('submit', updateMenuItem);

async function updateMenuItem(event) {
  event.preventDefault();
  const formData = {
    item_id: document.getElementById('editMenuItemId').value,
    item_name: document.getElementById('editItemName').value,
    price: document.getElementById('editItemPrice').value,
    category: document.getElementById('editItemCategory').value,
    description: document.getElementById('editItemDescription').value,
    image_url: document.getElementById('editItemImageUrl').value,
    is_avail: document.getElementById('editItemAvailable').checked ? 1 : 0
  };
  try {
    await apiCall(`/menu/${formData.item_id}`, {
      method: 'PUT',
      body: JSON.stringify(formData)
    });
    closeModal('editMenuItemModal');
    loadMenuManagement();
  } catch (error) {
    console.error('Failed to update menu item:', error);
    alert('Failed to update menu item');
  }
}

// Show the add menu item modal
function showAddMenuItem() {
  document.getElementById('addMenuItemForm').reset();
  document.getElementById('addItemAvailable').checked = true;
  document.getElementById('addMenuItemModal').style.display = 'block';
}

// Add a new menu item
async function addMenuItem(event) {
  event.preventDefault();
  const submitBtn = event.target.querySelector('button[type="submit"]');
  submitBtn.disabled = true; // Disable button to prevent double click

  const formData = {
    item_name: document.getElementById('addItemName').value,
    price: document.getElementById('addItemPrice').value,
    category: document.getElementById('addItemCategory').value,
    description: document.getElementById('addItemDescription').value,
    image_url: document.getElementById('addItemImageUrl').value,
    is_avail: document.getElementById('addItemAvailable').checked ? 1 : 0
  };

  try {
    await apiCall('/menu', {
      method: 'POST',
      body: JSON.stringify(formData)
    });
    closeModal('addMenuItemModal');
    loadMenuManagement(); // Reload the menu items
  } catch (error) {
    console.error('Failed to add menu item:', error);
    alert('Failed to add menu item');
  } finally {
    submitBtn.disabled = false; // Re-enable button
  }
}


// Close modal
function closeModal(modalId) {
  document.getElementById(modalId).style.display = 'none';
}

// Add event listener for the add menu item form
document.getElementById('addMenuItemForm').addEventListener('submit', addMenuItem);

async function deleteMenuItem(itemId) {
  if (confirm('Delete this menu item?')) {
    await apiCall(`/menu/${itemId}`, { method: 'DELETE' });
    loadMenuManagement();
  }
}

async function toggleMenuItemAvailability(itemId, currentStatus) {
  await apiCall(`/menu/${itemId}/availability`, {
    method: 'PATCH',
    body: JSON.stringify({ is_avail: !currentStatus })
  });
  loadMenuManagement();
}


// Update date and time
function updateDateTime() {
  const now = new Date();
  const options = {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  };
  document.getElementById('currentDateTime').textContent = now.toLocaleDateString('en-IN', options);
}

// Format date and time
function formatDateTime(dateTime) {
  return new Date(dateTime).toLocaleString('en-IN');
}

// Update reservation status
async function updateReservationStatus(reservationId, status) {
  try {
    // This would be an API call to update reservation status
    console.log(`Updating reservation ${reservationId} to ${status}`);
    alert(`Reservation ${status} successfully`);
    loadReservations(); // Reload the table
  } catch (error) {
    console.error('Failed to update reservation:', error);
    alert('Failed to update reservation');
  }
}
// Load employees
async function loadEmployees() {
  try {
    const employees = await apiCall('/employees');
    const tableBody = document.querySelector('#employeesTable tbody');
    tableBody.innerHTML = employees.map(emp => `
      <tr>
        <td>${emp.emp_id}</td>
        <td>${emp.name}</td>
        <td>${emp.phone}</td>
        <td>${emp.role}</td>
        <td>${new Date(emp.hire_date).toLocaleDateString()}</td>
        <td>${emp.username}</td>
        <td>
          <button class="action-btn" onclick="editEmployee(${emp.emp_id})">Edit</button>
          <button class="action-btn delete" onclick="deleteEmployee(${emp.emp_id})">Delete</button>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    alert('Failed to load employees');
    console.error(error);
  }
}

// Show add employee modal
function showAddEmployeeModal() {
  document.getElementById('employeeModalTitle').textContent = 'Add Employee';
  document.getElementById('employeeForm').reset();
  document.getElementById('employeeId').value = '';
  document.getElementById('employeeModal').style.display = 'block';
}

// Edit employee
async function editEmployee(id) {
  try {
    const employee = await apiCall(`/employees/${id}`);
    document.getElementById('employeeModalTitle').textContent = 'Edit Employee';
    document.getElementById('employeeId').value = employee.emp_id;
    document.getElementById('employeeName').value = employee.name;
    document.getElementById('employeePhone').value = employee.phone;
    document.getElementById('employeeRole').value = employee.role;
    document.getElementById('employeeHireDate').value = employee.hire_date;
    document.getElementById('employeeUsername').value = employee.username;
    document.getElementById('employeePassword').value = ''; // Don't show password
    document.getElementById('employeeModal').style.display = 'block';
  } catch (error) {
    alert('Failed to load employee data');
    console.error(error);
  }
}

// Save employee (add or update)
async function saveEmployee(event) {
  event.preventDefault();
  const id = document.getElementById('employeeId').value;
  const data = {
    name: document.getElementById('employeeName').value,
    phone: document.getElementById('employeePhone').value,
    role: document.getElementById('employeeRole').value,
    hire_date: document.getElementById('employeeHireDate').value,
    username: document.getElementById('employeeUsername').value,
    password: document.getElementById('employeePassword').value,
  };
  try {
    if (id) {
      // Update
      await apiCall(`/employees/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    } else {
      // Add
      await apiCall('/employees', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    }
    closeModal('employeeModal');
    loadEmployees();
  } catch (error) {
    alert('Failed to save employee');
    console.error(error);
  }
}

// Delete employee
async function deleteEmployee(id) {
  if (!confirm('Are you sure you want to delete this employee?')) return;
  try {
    await apiCall(`/employees/${id}`, { method: 'DELETE' });
    loadEmployees();
  } catch (error) {
    alert('Failed to delete employee');
    console.error(error);
  }
}

// Close modal
function closeModal(modalId) {
  document.getElementById(modalId).style.display = 'none';
}

// load orders
async function loadOrders() {
  try {
    const orders = await apiCall('/orders');
    const tableBody = document.getElementById('ordersTable');
    tableBody.innerHTML = orders.map(order => `
      <tr>
        <td>${order.order_id}</td>
        <td>₹${order.total_amount}</td>
        <td>${order.status}</td>
        <td>${formatDateTime(order.order_time)}</td>
        <td>
          <button class="action-btn delete" onclick="deleteOrder(${order.order_id})">Delete</button>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    alert('Failed to load orders');
    console.error(error);
  }
}

// delete orders
async function deleteOrder(orderId) {
  if (!confirm('Are you sure you want to delete this order?')) return;
  try {
    await apiCall(`/orders/${orderId}`, { method: 'DELETE' });
    loadOrders();
  } catch (error) {
    alert('Failed to delete order');
    console.error(error);
  }
}

// load payments
async function loadPayments() {
  try {
    const payments = await apiCall('/payments');
    const tableBody = document.getElementById('paymentsTable');
    tableBody.innerHTML = payments.map(payment => `
      <tr>
        <td>${payment.payment_id}</td>
        <td>${payment.order_id}</td>
        <td>${payment.payment_method}</td>
        <td>${formatDateTime(payment.payment_time)}</td>
        <td>₹${payment.amount}</td>
        <td>${payment.status}</td>
        <td>
          <button class="action-btn delete" onclick="deletePayment(${payment.payment_id})">Delete</button>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    alert('Failed to load payments');
    console.error(error);
  }
}

// delete payments
async function deletePayment(paymentId) {
  if (!confirm('Are you sure you want to delete this payment?')) return;
  try {
    await apiCall(`/payments/${paymentId}`, { method: 'DELETE' });
    loadPayments();
  } catch (error) {
    alert('Failed to delete payment');
    console.error(error);
  }
}
