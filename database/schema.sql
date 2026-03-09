--Database

CREATE DATABASE restaurant_management;
USE restaurant_management;

-- Customers table
CREATE TABLE Customers (
    customer_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(15) NOT NULL,
    email_id VARCHAR(100) NOT NULL UNIQUE
);

-- Tables table
CREATE TABLE Tables (
    table_id INT PRIMARY KEY AUTO_INCREMENT,
    table_no INT NOT NULL UNIQUE,
    capacity INT NOT NULL,
    is_avail BOOLEAN DEFAULT TRUE
);

-- Employees table
CREATE TABLE Employees (
    emp_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(15) NOT NULL,
    role ENUM('manager', 'counter_attendant') NOT NULL,
    hire_date DATE NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL
);

-- Menu_items table
CREATE TABLE Menu_items (
    item_id INT PRIMARY KEY AUTO_INCREMENT,
    item_name VARCHAR(100) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    category VARCHAR(50) NOT NULL,
    is_avail BOOLEAN DEFAULT TRUE,
    description TEXT,
    image_url VARCHAR(255)
);

-- Reserves table
CREATE TABLE Reserves (
    res_id INT PRIMARY KEY AUTO_INCREMENT,
    guests INT NOT NULL,
    status ENUM('pending', 'confirmed', 'completed', 'cancelled') DEFAULT 'pending',
    res_time DATETIME NOT NULL,
    table_id INT,
    customer_id INT,
    FOREIGN KEY (table_id) REFERENCES Tables(table_id),
    FOREIGN KEY (customer_id) REFERENCES Customers(customer_id)
);

-- Orders table
CREATE TABLE Orders (
    order_id INT PRIMARY KEY AUTO_INCREMENT,
    order_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    status ENUM('pending', 'preparing', 'ready', 'served', 'cancelled') DEFAULT 'pending',
    total_amount DECIMAL(10,2) DEFAULT 0,
    emp_id INT,
    table_id INT,
    customer_id INT,
    FOREIGN KEY (emp_id) REFERENCES Employees(emp_id) cascade on delete,
    FOREIGN KEY (table_id) REFERENCES Tables(table_id) cascade on delete,
    FOREIGN KEY (customer_id) REFERENCES Customers(customer_id) cascade on delete
);

-- Payments table
CREATE TABLE Payments (
    payment_id INT PRIMARY KEY AUTO_INCREMENT,
    amount DECIMAL(10,2) NOT NULL,
    status ENUM('pending', 'completed', 'failed') DEFAULT 'pending',
    payment_method ENUM('cash', 'card', 'upi') NOT NULL,
    payment_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    order_id INT,
    FOREIGN KEY (order_id) REFERENCES Orders(order_id) cascade on delete
);

-- Contains table (Order items)
CREATE TABLE Contains (
    id INT PRIMARY KEY AUTO_INCREMENT,
    quantity INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    item_id INT,
    order_id INT,
    FOREIGN KEY (item_id) REFERENCES Menu_items(item_id),
    FOREIGN KEY (order_id) REFERENCES Orders(order_id)
);

-- Insert sample data
INSERT INTO Tables (table_no, capacity) VALUES 
(1, 2), (2, 4), (3, 6), (4, 2), (5, 8), (6, 4), (7, 2), (8, 6);

INSERT INTO Employees (name, phone, role, hire_date, username, password) VALUES 
('John Manager', '1234567890', 'manager', '2024-01-01', 'manager', 'manager123'),
('Jane Cashier', '0987654321', 'counter_attendant', '2024-02-01', 'cashier', 'cashier123');

INSERT INTO Menu_items (item_name, price, category, description, image_url) VALUES 
('Margherita Pizza', 299.00, 'Main Course', 'Fresh tomatoes, mozzarella cheese, basil', 'pizza.jpg'),
('Caesar Salad', 199.00, 'Appetizer', 'Romaine lettuce, croutons, parmesan cheese', 'salad.jpg'),
('Chicken Biryani', 349.00, 'Main Course', 'Aromatic basmati rice with spiced chicken', 'biryani.jpg'),
('Chocolate Cake', 149.00, 'Dessert', 'Rich chocolate cake with cream frosting', 'cake.jpg'),
('Fresh Juice', 99.00, 'Beverages', 'Freshly squeezed seasonal fruit juice', 'juice.jpg');
