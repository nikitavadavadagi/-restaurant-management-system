// attendent.js

let currentEmployee = null;
let currentOrder = [];
let currentTable = null;
let currentCustomer = null;
let menuItems = [];
let selectedPaymentMethod = null;
let lastOrderId = null;

// Initialize attendant dashboard
document.addEventListener('DOMContentLoaded', function () {
    // Check if user is logged in as counter attendant
    const employee = JSON.parse(localStorage.getItem('employee') || '{}');
    if (!employee.id || employee.role !== 'counter_attendant') {
        window.location.href = 'employee-login.html';
        return;
    }

    currentEmployee = employee;
    document.getElementById('attendantName').textContent = employee.name;

    // Load initial data
    loadMenuItems();
    // loadTables();
    loadCustomers();
    loadActiveOrders();
});

// Load menu items for attendant (with prices)
async function loadMenuItems() {
    try {
        menuItems = await apiCall('/menu');
        displayAttendantMenu(menuItems);
    } catch (error) {
        console.error('Failed to load menu items:', error);
    }
}

// Display menu items for attendant
function displayAttendantMenu(items) {
    const menuGrid = document.getElementById('attendantMenuGrid');

    menuGrid.innerHTML = items.map(item => `
        <div class="attendant-menu-item" onclick="addToOrder(${item.item_id})" data-category="${item.category}">
            <h4>${item.item_name}</h4>
            <div class="price">₹${item.price}</div>
            <p class="description">${item.description || ''}</p>
        </div>
    `).join('');
}

// Filter menu for attendant
function filterAttendantMenu(category) {
    // Update active filter button
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    let filteredItems = menuItems;
    if (category !== 'all') {
        filteredItems = menuItems.filter(item => item.category === category);
    }

    displayAttendantMenu(filteredItems);
}

// Load available tables
async function loadTables() {
    try {
        // This would be an API call to get available tables
        const tableSelect = document.getElementById('tableSelect');

        // Mock data for tables
        const tables = [
            { table_id: 1, table_no: 1, capacity: 2, is_avail: true },
            { table_id: 2, table_no: 2, capacity: 4, is_avail: true },
            { table_id: 3, table_no: 3, capacity: 6, is_avail: true },
            { table_id: 5, table_no: 4, capacity: 2, is_avail: true },
            { table_id: 6, table_no: 5, capacity: 2, is_avail: true },
            { table_id: 7, table_no: 6, capacity: 2, is_avail: true },
            { table_id: 8, table_no: 7, capacity: 2, is_avail: true },
        ];

        tableSelect.innerHTML = '<option value="">Select Table</option>' +
            tables.filter(table => table.is_avail)
                .map(table => `<option value="${table.table_id}">Table ${table.table_no} (${table.capacity} seats)</option>`)
                .join('');  

    } catch (error) {
        console.error('Failed to load tables:', error);
    }
}

// Load customers (for reservations)
async function loadCustomers() {
    try {
        // This would load customers who have reservations for today
        const customerSelect = document.getElementById('customerSelect');
        customerSelect.innerHTML = '<option value="">Walk-in Customer</option>';

    } catch (error) {
        console.error('Failed to load customers:', error);
    }
}

// Add item to current order
function addToOrder(itemId) {
    const item = menuItems.find(i => i.item_id === itemId);
    if (!item) return;

    const existingOrderItem = currentOrder.find(orderItem => orderItem.item_id === itemId);

    if (existingOrderItem) {
        existingOrderItem.quantity++;
        existingOrderItem.amount = existingOrderItem.quantity * item.price;
    } else {
        currentOrder.push({
            item_id: itemId,
            item_name: item.item_name,
            price: item.price,
            quantity: 1,
            amount: item.price
        });
    }

    updateOrderDisplay();
}

// Update order display
function updateOrderDisplay() {
    const orderItemsContainer = document.getElementById('currentOrderItems');

    if (currentOrder.length === 0) {
        orderItemsContainer.innerHTML = '<p class="empty-order">No items in order</p>';
    } else {
        orderItemsContainer.innerHTML = currentOrder.map(item => `
            <div class="order-item">
                <div class="order-item-info">
                    <strong>${item.item_name}</strong><br>
                    ₹${item.price} each
                </div>
                <div class="order-item-controls">
                    <button class="qty-btn" onclick="updateQuantity(${item.item_id}, -1)">-</button>
                    <span class="quantity">${item.quantity}</span>
                    <button class="qty-btn" onclick="updateQuantity(${item.item_id}, 1)">+</button>
                    <button class="remove-item-btn" onclick="removeFromOrder(${item.item_id})">Remove</button>
                </div>
                <div class="item-total">₹${item.amount}</div>
            </div>
        `).join('');
    }

    updateOrderTotal();
}

// Update item quantity
function updateQuantity(itemId, change) {
    const orderItem = currentOrder.find(item => item.item_id === itemId);
    if (!orderItem) return;

    orderItem.quantity += change;

    if (orderItem.quantity <= 0) {
        removeFromOrder(itemId);
    } else {
        orderItem.amount = orderItem.quantity * orderItem.price;
        updateOrderDisplay();
    }
}

// Remove item from order
function removeFromOrder(itemId) {
    currentOrder = currentOrder.filter(item => item.item_id !== itemId);
    updateOrderDisplay();
}

// Update order total
function updateOrderTotal() {
    const subtotal = currentOrder.reduce((sum, item) => sum + Number(item.amount), 0);
    const tax = subtotal * 0.05; // 5% tax
    const total = subtotal + tax;

    document.getElementById('subtotal').textContent = subtotal.toFixed(2);
    document.getElementById('tax').textContent = tax.toFixed(2);
    document.getElementById('grandTotal').textContent = total.toFixed(2);
}

// Update current table
function updateCurrentTable() {
    currentTable = document.getElementById('tableSelect').value;
}

// Clear current order
function clearOrder() {
    if (confirm('Are you sure you want to clear the current order?')) {
        currentOrder = [];
        currentTable = null;
        currentCustomer = null;
        document.getElementById('tableNumber').value = '';
        document.getElementById('customerSelect').value = '';
        updateOrderDisplay();
        console.log('clearOrder called');
    }
}

// Place order
async function placeOrder() {
    const tableNumber = document.getElementById('tableNumber').value;
    if (!tableNumber) {
        alert('Please enter a table number');
        return;
    }

    try {
        // First check/create table
        const tableResponse = await apiCall('/tables/check', {
            method: 'POST',
            body: JSON.stringify({ table_no: tableNumber })
        });

        const orderData = {
            table_id: tableResponse.table_id,
            customer_id: currentCustomer || null,
            emp_id: currentEmployee.id,
            items: currentOrder,
            total_amount: parseFloat(document.getElementById('grandTotal').textContent)
        };

        const orderResponse = await apiCall('/orders', {
            method: 'POST',
            body: JSON.stringify(orderData)
        });

        if (orderResponse.success) {
            lastOrderId = orderResponse.orderId;
            alert(`Order placed successfully! ${tableResponse.message}`);
            document.getElementById('paymentSection').style.display = 'block';
            loadActiveOrders();
        }
    } catch (error) {
        console.error('Order placement failed:', error);
        alert('Failed to place order: ' + error.message);
    }
}



// Select payment method
function selectPaymentMethod(method) {
    selectedPaymentMethod = method;

    // Update button states
    document.querySelectorAll('.payment-method-btn').forEach(btn => {
        btn.classList.remove('selected');
    });
    event.target.classList.add('selected');
}

// Process payment
async function processPayment() {
    if (!selectedPaymentMethod) {
        alert('Please select a payment method');
        return;
    }
    if (!lastOrderId) {
        alert('No order to process payment for.');
        return;
    }
    try {
        const paymentData = {
            amount: parseFloat(document.getElementById('grandTotal').textContent),
            payment_method: selectedPaymentMethod,
            order_id: lastOrderId // Use the real order ID here!
        };
        const response = await apiCall('/payments', {
            method: 'POST',
            body: JSON.stringify(paymentData)
        });
        if (response.success) {
            alert('Payment processed successfully!');
            generateInvoice();
            // clearOrder();
            // cancelPayment();
            loadActiveOrders();
            lastOrderId = null; // Reset after payment
        } else {
            alert('Failed to process payment');
        }
    } catch (error) {
        console.error('Failed to process payment:', error);
        alert('Payment processing failed');
    }
}


// Cancel payment
function cancelPayment() {
    document.getElementById('paymentSection').style.display = 'none';
    selectedPaymentMethod = null;
    document.querySelectorAll('.payment-method-btn').forEach(btn => {
        btn.classList.remove('selected');
    });
}

// Generate invoice
function generateInvoice() {
    const invoiceData = {
        order_id: lastOrderId, // Would be actual order ID
        table: currentTable,
        items: currentOrder,
        subtotal: document.getElementById('subtotal').textContent,
        tax: document.getElementById('tax').textContent,
        total: document.getElementById('grandTotal').textContent,
        payment_method: selectedPaymentMethod,
        timestamp: new Date().toLocaleString()
    };

    // This would generate and print an actual invoice
    console.log('Invoice generated:', invoiceData);

    if (confirm('Would you like to print the invoice?')) {
        printInvoice(invoiceData);
    }
}

// Print invoice
function printInvoice(invoiceData) {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
        <head>
            <title>Invoice - ${invoiceData.order_id}</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                .header { text-align: center; margin-bottom: 30px; }
                .invoice-details { margin-bottom: 20px; }
                .items-table { width: 100%; border-collapse: collapse; }
                .items-table th, .items-table td { 
                    border: 1px solid #ddd; 
                    padding: 8px; 
                    text-align: left; 
                }
                .total-section { margin-top: 20px; text-align: right; }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>Tasty Bites Restaurant</h1>
                <p>Invoice #${invoiceData.order_id}</p>
            </div>
            <div class="invoice-details">
                <p><strong>Date:</strong> ${invoiceData.timestamp}</p>
                <p><strong>Table:</strong> ${invoiceData.table}</p>
                <p><strong>Payment Method:</strong> ${invoiceData.payment_method}</p>
            </div>
            <table class="items-table">
                <thead>
                    <tr>
                        <th>Item</th>
                        <th>Quantity</th>
                        <th>Price</th>
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${invoiceData.items.map(item => `
                        <tr>
                            <td>${item.item_name}</td>
                            <td>${item.quantity}</td>
                            <td>₹${item.price}</td>
                            <td>₹${item.amount}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
            <div class="total-section">
                <p><strong>Subtotal: ₹${invoiceData.subtotal}</strong></p>
                <p><strong>Tax (5%): ₹${invoiceData.tax}</strong></p>
                <p><strong>Total: ₹${invoiceData.total}</strong></p>
            </div>
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

// Load active orders
async function loadActiveOrders() {
  try {
    const orders = await apiCall('/orders');
    // If backend already filters, this is redundant.
    // If not, filter here:
    const activeOrders = orders.filter(order => order.status !== 'served');
    const activeOrdersList = document.getElementById('activeOrdersList');
    activeOrdersList.innerHTML = activeOrders.map(order => `
      <div class="active-order-item" data-order-id="${order.order_id}">
        <strong>Order #${order.order_id}</strong> - Table ${order.table_no || 'N/A'}<br>
        Status: ${order.status || 'pending'}<br>
        Total: ₹${order.total_amount}
        <div class="order-actions">
          <button class="served-btn" onclick="markOrderAsServed(${order.order_id})">Served</button>
          <button class="delete-order-btn" onclick="deleteOrder(${order.order_id})">Delete</button>
        </div>
      </div>
    `).join('');
  } catch (error) {
    console.error('Failed to load active orders:', error);
    activeOrdersList.innerHTML = '<p>Failed to load orders</p>';
  }
}


async function markOrderAsServed(orderId) {
    if (confirm('Mark this order as served?')) {
        try {
            await apiCall(`/orders/${orderId}/served`, { method: 'PATCH' });
            loadActiveOrders();
        } catch (error) {
            console.error('Failed to mark order as served:', error);
            alert('Failed to mark order as served');
        }
    }
}

async function deleteOrder(orderId) {
    if (confirm('Delete this order after serving?')) {
        try {
            await apiCall(`/orders/${orderId}`, { method: 'DELETE' });
            loadActiveOrders();
        } catch (error) {
            console.error('Failed to delete order:', error);
            alert('Failed to delete order');
        }
    }
}


// Search menu items
document.getElementById('menuSearch').addEventListener('input', function (e) {
    const searchTerm = e.target.value.toLowerCase();
    const filteredItems = menuItems.filter(item =>
        item.item_name.toLowerCase().includes(searchTerm) ||
        item.category.toLowerCase().includes(searchTerm)
    );
    displayAttendantMenu(filteredItems);
});
