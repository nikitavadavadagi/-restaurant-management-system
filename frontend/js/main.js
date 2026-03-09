// main.js
// Main navigation functions
function goToCustomerDashboard() {
    window.location.href = 'customer-dashboard.html';
}

function goToEmployeeLogin() {
    window.location.href = 'employee-login.html';
}

// Common utility functions
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR'
    }).format(amount);
}

function formatDateTime(dateTime) {
    return new Date(dateTime).toLocaleString('en-IN');
}

// API base URL
const API_BASE_URL = 'http://localhost:3000/api';

// Common fetch function with error handling
async function apiCall(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('API call failed:', error);
        throw error;
    }
}
