-- =========================================================
-- TOUR MANAGEMENT SYSTEM
-- Database: Tourdb_Final
-- MySQL 8.x compatible
--
-- IMPORTANT:
-- This script rebuilds the database from scratch.
-- Running it again will DELETE existing Tourdb_Final data.
--
-- Excluded functions: ROUND, COALESCE, DATEDIFF, IFNULL,
-- GROUP_CONCAT, CONCAT, CURDATE, NOW.
-- No triggers and no extra indexes are created.
-- Stored procedures: 4 | Views: 4 | Subqueries: 4
-- Existing 17-table design is retained.
-- =========================================================

CREATE DATABASE IF NOT EXISTS Tourdb_Final;
USE Tourdb_Final;

-- =========================================================
-- 1. RESET EXISTING OBJECTS
-- =========================================================

DROP VIEW IF EXISTS v_CustomerBookingReport;
DROP VIEW IF EXISTS v_TourDetails;
DROP VIEW IF EXISTS v_PaymentReport;
DROP VIEW IF EXISTS v_ReviewReport;

DROP PROCEDURE IF EXISTS AddBooking;
DROP PROCEDURE IF EXISTS UpdateBookingStatus;
DROP PROCEDURE IF EXISTS DeleteBooking;
DROP PROCEDURE IF EXISTS SearchTours;



DROP TABLE IF EXISTS Review;
DROP TABLE IF EXISTS Payment;
DROP TABLE IF EXISTS Booking;
DROP TABLE IF EXISTS TourDestination;
DROP TABLE IF EXISTS Tour;
DROP TABLE IF EXISTS Room;
DROP TABLE IF EXISTS RoomTypePrice;
DROP TABLE IF EXISTS Hotel;
DROP TABLE IF EXISTS Vehicle;
DROP TABLE IF EXISTS Driver;
DROP TABLE IF EXISTS Destination;
DROP TABLE IF EXISTS Discount;
DROP TABLE IF EXISTS GuideLanguage;
DROP TABLE IF EXISTS Guide;
DROP TABLE IF EXISTS Staff;
DROP TABLE IF EXISTS Customer;
DROP TABLE IF EXISTS `User`;



-- =========================================================
-- 2. CREATE TABLES (ORIGINAL 17 TABLES)
-- =========================================================

CREATE TABLE `User` (
    UserID INT PRIMARY KEY AUTO_INCREMENT,
    Email VARCHAR(60) NOT NULL UNIQUE,
    PasswordHash VARCHAR(255) NOT NULL,
    Role ENUM('Admin','Staff','Customer') NOT NULL,
    IsActive BOOLEAN DEFAULT TRUE,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE Customer (
    CustomerID INT PRIMARY KEY,
    CustomerName VARCHAR(50),
    CustomerPhone VARCHAR(20),
    Email VARCHAR(60),
    City VARCHAR(50),
    UserID INT UNIQUE,
    FOREIGN KEY (UserID) REFERENCES `User`(UserID)
);

CREATE TABLE Staff (
    StaffID INT PRIMARY KEY AUTO_INCREMENT,
    UserID INT NOT NULL UNIQUE,
    StaffName VARCHAR(50),
    StaffPhone VARCHAR(20),
    FOREIGN KEY (UserID) REFERENCES `User`(UserID)
);

CREATE TABLE Guide (
    GuideID INT PRIMARY KEY,
    GuideName VARCHAR(50),
    GuidePhone VARCHAR(20)
);

CREATE TABLE GuideLanguage (
    GuideID INT,
    Language VARCHAR(30),
    PRIMARY KEY (GuideID, Language),
    FOREIGN KEY (GuideID) REFERENCES Guide(GuideID)
);

CREATE TABLE Hotel (
    HotelID INT PRIMARY KEY,
    HotelName VARCHAR(60),
    City VARCHAR(50),
    HotelRating DECIMAL(2,1)
);

CREATE TABLE RoomTypePrice (
    HotelID INT,
    RoomType VARCHAR(30),
    RoomPrice DECIMAL(10,2),
    PRIMARY KEY (HotelID, RoomType),
    FOREIGN KEY (HotelID) REFERENCES Hotel(HotelID)
);

CREATE TABLE Room (
    RoomID INT PRIMARY KEY,
    HotelID INT NOT NULL,
    RoomType VARCHAR(30) NOT NULL,
    Availability VARCHAR(20),
    FOREIGN KEY (HotelID, RoomType)
        REFERENCES RoomTypePrice(HotelID, RoomType)
);

CREATE TABLE Driver (
    DriverID INT PRIMARY KEY,
    DriverName VARCHAR(50),
    DriverPhone VARCHAR(20)
);

CREATE TABLE Vehicle (
    VehicleID INT PRIMARY KEY,
    VehicleType VARCHAR(40),
    Seats INT,
    DriverID INT,
    FOREIGN KEY (DriverID) REFERENCES Driver(DriverID)
);

CREATE TABLE Destination (
    DestID INT PRIMARY KEY,
    DestName VARCHAR(60),
    Region VARCHAR(50)
);

CREATE TABLE Discount (
    DiscountID INT PRIMARY KEY,
    DiscountTitle VARCHAR(60),
    Percentage DECIMAL(5,2),
    StartDate DATE,
    EndDate DATE
);

CREATE TABLE Tour (
    TourID INT PRIMARY KEY,
    TourName VARCHAR(60),
    Duration INT,
    TourPrice DECIMAL(10,2),
    Description TEXT,
    GuideID INT,
    HotelID INT,
    VehicleID INT,
    DiscountID INT,
    FOREIGN KEY (GuideID) REFERENCES Guide(GuideID),
    FOREIGN KEY (HotelID) REFERENCES Hotel(HotelID),
    FOREIGN KEY (VehicleID) REFERENCES Vehicle(VehicleID),
    FOREIGN KEY (DiscountID) REFERENCES Discount(DiscountID)
);

CREATE TABLE TourDestination (
    TourID INT,
    DestID INT,
    VisitOrder INT,
    PRIMARY KEY (TourID, DestID),
    FOREIGN KEY (TourID) REFERENCES Tour(TourID),
    FOREIGN KEY (DestID) REFERENCES Destination(DestID)
);

CREATE TABLE Booking (
    BookingID INT PRIMARY KEY,
    CustomerID INT NOT NULL,
    TourID INT NOT NULL,
    BookingDate DATE,
    NumPersons INT,
    Status VARCHAR(30),
    FOREIGN KEY (CustomerID) REFERENCES Customer(CustomerID),
    FOREIGN KEY (TourID) REFERENCES Tour(TourID)
);

CREATE TABLE Payment (
    PaymentID INT PRIMARY KEY,
    BookingID INT NOT NULL,
    Amount DECIMAL(10,2),
    Method VARCHAR(30),
    PaymentDate DATE,
    PayStatus VARCHAR(30),
    FOREIGN KEY (BookingID) REFERENCES Booking(BookingID)
);

CREATE TABLE Review (
    ReviewID INT PRIMARY KEY,
    CustomerID INT NOT NULL,
    TourID INT NOT NULL,
    ReviewRating INT,
    Comment TEXT,
    ReviewDate DATE,
    FOREIGN KEY (CustomerID) REFERENCES Customer(CustomerID),
    FOREIGN KEY (TourID) REFERENCES Tour(TourID)
);

-- =========================================================
-- 3. INSERT SAMPLE DATA
-- =========================================================

INSERT INTO `User`
(UserID, Email, PasswordHash, Role, IsActive)
VALUES
(1, 'admin@tourdb.com', 'demo_admin_hash', 'Admin', TRUE),
(2, 'staff@tourdb.com', 'demo_staff_hash', 'Staff', TRUE),
(3, 'ali@gmail.com', 'demo_customer1_hash', 'Customer', TRUE),
(4, 'sara@gmail.com', 'demo_customer2_hash', 'Customer', TRUE),
(5, 'ahmed@gmail.com', 'demo_customer3_hash', 'Customer', TRUE);

INSERT INTO Customer
(CustomerID, CustomerName, CustomerPhone, Email, City, UserID)
VALUES
(1001, 'Ali Raza', '03001112233', 'ali@gmail.com', 'Lahore', 3),
(1002, 'Sara Ahmed', '03112223344', 'sara@gmail.com', 'Karachi', 4),
(1003, 'Ahmed Khan', '03223334455', 'ahmed@gmail.com', 'Islamabad', 5);

INSERT INTO Staff (StaffID, UserID, StaffName, StaffPhone)
VALUES (201, 2, 'Usman Tariq', '03005556677');

INSERT INTO Guide (GuideID, GuideName, GuidePhone)
VALUES
(1, 'Ali', '03001234567'),
(2, 'Ahmed', '03009876543'),
(3, 'Sara', '03111234567');

INSERT INTO GuideLanguage (GuideID, Language)
VALUES
(1, 'English'), (1, 'Urdu'), (1, 'Arabic'),
(2, 'Urdu'), (2, 'Punjabi'),
(3, 'English'), (3, 'French');

INSERT INTO Hotel (HotelID, HotelName, City, HotelRating)
VALUES
(101, 'Pearl Hotel', 'Lahore', 4.5),
(102, 'Mountain Hotel', 'Hunza', 4.8);

INSERT INTO RoomTypePrice (HotelID, RoomType, RoomPrice)
VALUES
(101, 'Single', 5000),
(101, 'Double', 8000),
(102, 'Single', 6000);

INSERT INTO Room (RoomID, HotelID, RoomType, Availability)
VALUES
(1001, 101, 'Single', 'Yes'),
(1002, 101, 'Single', 'No'),
(1003, 101, 'Double', 'Yes'),
(1004, 102, 'Single', 'Yes');

INSERT INTO Driver (DriverID, DriverName, DriverPhone)
VALUES
(501, 'Ahmed', '03001112222'),
(502, 'Bilal', '03002223333');

INSERT INTO Vehicle (VehicleID, VehicleType, Seats, DriverID)
VALUES
(1, 'Bus', 40, 501),
(2, 'Van', 12, 502),
(3, 'Coaster', 30, 501);

INSERT INTO Destination (DestID, DestName, Region)
VALUES
(201, 'Hunza Valley', 'Gilgit-Baltistan'),
(202, 'Skardu', 'Gilgit-Baltistan'),
(203, 'Murree', 'Punjab'),
(204, 'Naran', 'Khyber Pakhtunkhwa'),
(205, 'Swat', 'Khyber Pakhtunkhwa');

INSERT INTO Discount
(DiscountID, DiscountTitle, Percentage, StartDate, EndDate)
VALUES
(301, 'Summer Discount', 10.00, '2026-06-01', '2026-08-31'),
(302, 'Family Discount', 15.00, '2026-09-01', '2026-12-31');

INSERT INTO Tour
(TourID, TourName, Duration, TourPrice, Description,
 GuideID, HotelID, VehicleID, DiscountID)
VALUES
(1, 'Hunza Tour', 7, 50000, 'Northern trip', 1, 101, 1, NULL),
(2, 'Skardu Tour', 5, 40000, 'Mountain trip', 2, 102, 2, NULL),
(3, 'Murree Tour', 3, 25000, 'Family trip', 1, 101, 3, NULL);

INSERT INTO TourDestination (TourID, DestID, VisitOrder)
VALUES
(1, 201, 1), (1, 204, 2), (1, 205, 3),
(2, 202, 1), (2, 201, 2),
(3, 203, 1);

INSERT INTO Booking
(BookingID, CustomerID, TourID, BookingDate, NumPersons, Status)
VALUES
(401, 1001, 1, '2026-11-01', 2, 'Confirmed'),
(402, 1002, 2, '2026-11-05', 3, 'Pending'),
(403, 1003, 3, '2026-11-10', 4, 'Confirmed'),
(404, 1001, 3, '2026-11-15', 2, 'Cancelled');

INSERT INTO Payment
(PaymentID, BookingID, Amount, Method, PaymentDate, PayStatus)
VALUES
(501, 401, 100000, 'Bank Transfer', '2026-11-01', 'Paid'),
(502, 402, 40000, 'Cash', '2026-11-05', 'Pending'),
(503, 403, 100000, 'Card', '2026-11-10', 'Paid'),
(504, 404, 0, 'Cash', '2026-11-15', 'Refunded');

INSERT INTO Review
(ReviewID, CustomerID, TourID, ReviewRating, Comment, ReviewDate)
VALUES
(601, 1001, 1, 5, 'Excellent tour and beautiful places', '2026-11-12'),
(602, 1002, 2, 4, 'Amazing mountain experience', '2026-11-18'),
(603, 1003, 3, 5, 'Very enjoyable family trip', '2026-11-20');

-- =========================================================
-- 4. AUTHENTICATION QUERIES
-- The backend must compare a securely hashed password.
-- Never store plain-text passwords in PasswordHash.
-- =========================================================

-- Login: fetch an active account by email.
-- The backend verifies the submitted password against PasswordHash.
-- SELECT UserID, Email, PasswordHash, Role
-- FROM `User`
-- WHERE Email = 'ali@gmail.com' AND IsActive = TRUE;

-- Signup: create a User row first, then create its Customer profile.
-- Use the newly generated UserID returned by the database.
-- INSERT INTO `User` (Email, PasswordHash, Role, IsActive)
-- VALUES ('newcustomer@gmail.com', '<backend_generated_hash>', 'Customer', TRUE);
--
-- Example customer profile after retrieving the new UserID:
-- INSERT INTO Customer
-- (CustomerID, CustomerName, CustomerPhone, Email, City, UserID)
-- VALUES (1004, 'Usman Ali', '03001234567',
--         'newcustomer@gmail.com', 'Lahore', 6);
--
-- Public signup must always assign Role = 'Customer'.
-- Admin accounts should be created/managed by an administrator.

-- =========================================================
-- 5. CREATE / INSERT OPERATIONS
-- Uncomment and run the required examples individually.
-- IDs below are examples; choose unused IDs.
-- =========================================================

-- Add a customer account:
-- INSERT INTO `User` (Email, PasswordHash, Role, IsActive)
-- VALUES ('newcustomer@gmail.com', '<backend_generated_hash>', 'Customer', TRUE);
--
-- INSERT INTO Customer
-- (CustomerID, CustomerName, CustomerPhone, Email, City, UserID)
-- VALUES (1004, 'Usman Ali', '03001234567',
--         'newcustomer@gmail.com', 'Lahore', 6);

-- Add a tour (GuideID, HotelID and VehicleID must already exist):
-- INSERT INTO Tour
-- (TourID, TourName, Duration, TourPrice, Description,
--  GuideID, HotelID, VehicleID, DiscountID)
-- VALUES (4, 'Swat Tour', 4, 30000, 'Swat family trip',
--         3, 101, 2, NULL);

-- Add a booking:
-- INSERT INTO Booking
-- (BookingID, CustomerID, TourID, BookingDate, NumPersons, Status)
-- VALUES (405, 1002, 1, '2026-12-01', 2, 'Pending');

-- Add payment for that booking:
-- INSERT INTO Payment
-- (PaymentID, BookingID, Amount, Method, PaymentDate, PayStatus)
-- VALUES (505, 405, 100000, 'Cash', '2026-12-01', 'Paid');

-- Add a review:
-- INSERT INTO Review
-- (ReviewID, CustomerID, TourID, ReviewRating, Comment, ReviewDate)
-- VALUES (604, 1002, 1, 5, 'Excellent experience', '2026-12-02');

-- Add a destination to a tour:
-- INSERT INTO TourDestination (TourID, DestID, VisitOrder)
-- VALUES (4, 205, 1);

-- =========================================================
-- 6. READ / SELECT OPERATIONS
-- =========================================================

SELECT * FROM Customer;
SELECT * FROM Tour;
SELECT * FROM Booking;
SELECT * FROM Payment;
SELECT * FROM Review;
SELECT * FROM Destination;
SELECT * FROM Guide;
SELECT * FROM Hotel;
SELECT * FROM Vehicle;

-- Customer profile with login email:
SELECT
    Customer.CustomerID,
    Customer.CustomerName,
    Customer.CustomerPhone,
    Customer.Email,
    Customer.City,
    `User`.Role,
    `User`.IsActive
FROM Customer
INNER JOIN `User` ON Customer.UserID = `User`.UserID;

-- Tour listing for the customer page:
SELECT
    TourID, TourName, Duration, TourPrice, Description
FROM Tour
ORDER BY TourName;

-- =========================================================
-- 7. SEARCH OPERATIONS
-- =========================================================

-- Search customer by name:
SELECT *
FROM Customer
WHERE CustomerName LIKE '%Ali%';

-- Search customer by city:
SELECT *
FROM Customer
WHERE City = 'Lahore';

-- Search tour by partial name:
SELECT *
FROM Tour
WHERE TourName LIKE '%Hunza%';

-- Search tours by price range:
SELECT *
FROM Tour
WHERE TourPrice BETWEEN 20000 AND 50000;

-- Search destination by region:
SELECT *
FROM Destination
WHERE Region = 'Gilgit-Baltistan';

-- Search bookings by status:
SELECT *
FROM Booking
WHERE Status = 'Confirmed';

-- Search booking by customer:
SELECT *
FROM Booking
WHERE CustomerID = 1001;

-- Search payments by status:
SELECT *
FROM Payment
WHERE PayStatus = 'Pending';

-- =========================================================
-- 8. UPDATE OPERATIONS
-- =========================================================

-- Update customer phone:
-- UPDATE Customer
-- SET CustomerPhone = '03009998877'
-- WHERE CustomerID = 1001;

-- Update customer city:
-- UPDATE Customer
-- SET City = 'Lahore'
-- WHERE CustomerID = 1002;

-- Update tour price:
-- UPDATE Tour
-- SET TourPrice = 55000
-- WHERE TourID = 1;

-- Update booking status:
-- UPDATE Booking
-- SET Status = 'Confirmed'
-- WHERE BookingID = 402;

-- Update payment status:
-- UPDATE Payment
-- SET PayStatus = 'Paid'
-- WHERE PaymentID = 502;

-- Update review:
-- UPDATE Review
-- SET ReviewRating = 4, Comment = 'Good experience'
-- WHERE ReviewID = 601;

-- Update room availability:
-- UPDATE Room
-- SET Availability = 'No'
-- WHERE RoomID = 1001;

-- =========================================================
-- 9. DELETE OPERATIONS
-- Delete child records before parent records because of FKs.
-- =========================================================

-- Delete a review:
-- DELETE FROM Review WHERE ReviewID = 603;

-- Delete a booking and its payment:
-- DELETE FROM Payment WHERE BookingID = 404;
-- DELETE FROM Booking WHERE BookingID = 404;

-- Delete a customer (first delete their dependent records):
-- DELETE FROM Review WHERE CustomerID = 1001;
-- DELETE FROM Payment
-- WHERE BookingID IN (SELECT BookingID FROM Booking WHERE CustomerID = 1001);
-- DELETE FROM Booking WHERE CustomerID = 1001;
-- DELETE FROM Customer WHERE CustomerID = 1001;
-- Do not delete the User account until all dependent rows are removed.

-- Delete a tour (first delete its dependent records):
-- DELETE FROM Review WHERE TourID = 3;
-- DELETE FROM Payment
-- WHERE BookingID IN (SELECT BookingID FROM Booking WHERE TourID = 3);
-- DELETE FROM Booking WHERE TourID = 3;
-- DELETE FROM TourDestination WHERE TourID = 3;
-- DELETE FROM Tour WHERE TourID = 3;

-- =========================================================
-- 10. JOINS
-- =========================================================

-- INNER JOIN: customer booking details:
SELECT
    Customer.CustomerName,
    Booking.BookingID,
    Booking.BookingDate,
    Booking.NumPersons,
    Booking.Status
FROM Customer
INNER JOIN Booking
    ON Customer.CustomerID = Booking.CustomerID;

-- INNER JOIN: tour and guide:
SELECT
    Tour.TourName,
    Tour.TourPrice,
    Guide.GuideName
FROM Tour
INNER JOIN Guide ON Tour.GuideID = Guide.GuideID;

-- Multiple JOIN: complete tour information:
SELECT
    Tour.TourName,
    Tour.Duration,
    Tour.TourPrice,
    Guide.GuideName,
    Hotel.HotelName,
    Vehicle.VehicleType,
    Driver.DriverName
FROM Tour
INNER JOIN Guide ON Tour.GuideID = Guide.GuideID
INNER JOIN Hotel ON Tour.HotelID = Hotel.HotelID
INNER JOIN Vehicle ON Tour.VehicleID = Vehicle.VehicleID
LEFT JOIN Driver ON Vehicle.DriverID = Driver.DriverID;

-- LEFT JOIN: all customers, even those without bookings:
SELECT
    Customer.CustomerName,
    Booking.BookingID,
    Booking.Status
FROM Customer
LEFT JOIN Booking ON Customer.CustomerID = Booking.CustomerID;

-- RIGHT JOIN: all tours, even those without bookings:
SELECT
    Tour.TourName,
    Booking.BookingID,
    Booking.Status
FROM Booking
RIGHT JOIN Tour ON Booking.TourID = Tour.TourID;

-- Payment, booking, customer and tour details:
SELECT
    Payment.PaymentID,
    Customer.CustomerName,
    Tour.TourName,
    Payment.Amount,
    Payment.Method,
    Payment.PayStatus
FROM Payment
INNER JOIN Booking ON Payment.BookingID = Booking.BookingID
INNER JOIN Customer ON Booking.CustomerID = Customer.CustomerID
INNER JOIN Tour ON Booking.TourID = Tour.TourID;

-- Tour destinations in visit order:
SELECT
    Tour.TourName,
    Destination.DestName,
    Destination.Region,
    TourDestination.VisitOrder
FROM Tour
INNER JOIN TourDestination ON Tour.TourID = TourDestination.TourID
INNER JOIN Destination ON TourDestination.DestID = Destination.DestID
ORDER BY Tour.TourID, TourDestination.VisitOrder;

-- =========================================================
-- 11. CALCULATIONS AND ALLOWED SQL FUNCTIONS
-- =========================================================

-- Dashboard counts:
SELECT COUNT(*) AS TotalCustomers FROM Customer;
SELECT COUNT(*) AS TotalTours FROM Tour;
SELECT COUNT(*) AS TotalBookings FROM Booking;

-- Revenue from successful/paid payments only:
SELECT SUM(Amount) AS TotalRevenue
FROM Payment
WHERE PayStatus = 'Paid';

-- Average, highest and lowest tour price:
SELECT AVG(TourPrice) AS AverageTourPrice FROM Tour;
SELECT MAX(TourPrice) AS HighestTourPrice FROM Tour;
SELECT MIN(TourPrice) AS LowestTourPrice FROM Tour;

-- Total people in confirmed bookings:
SELECT SUM(NumPersons) AS TotalConfirmedPersons
FROM Booking
WHERE Status = 'Confirmed';

-- Average review rating:
SELECT AVG(ReviewRating) AS AverageRating
FROM Review;

-- Booking count per tour:
SELECT TourID, COUNT(*) AS TotalBookings
FROM Booking
GROUP BY TourID;

-- Total payments grouped by payment status:
SELECT PayStatus, SUM(Amount) AS TotalAmount
FROM Payment
GROUP BY PayStatus;

-- UPPER:
SELECT UPPER(CustomerName) AS CustomerNameUpper
FROM Customer;

-- LOWER:
SELECT LOWER(Email) AS CustomerEmailLower
FROM Customer;

-- LENGTH:
SELECT CustomerName, LENGTH(CustomerName) AS NameLength
FROM Customer;

-- Booking cost = tour price multiplied by number of persons:
SELECT
    Booking.BookingID,
    Tour.TourName,
    Booking.NumPersons,
    Tour.TourPrice,
    (Booking.NumPersons * Tour.TourPrice) AS TotalBookingCost
FROM Booking
INNER JOIN Tour ON Booking.TourID = Tour.TourID
WHERE Booking.Status <> 'Cancelled';

-- Discounted tour price; LEFT JOIN keeps tours without discounts:
SELECT
    Tour.TourName,
    Tour.TourPrice,
    Discount.Percentage,
    CASE
        WHEN Discount.Percentage IS NULL THEN Tour.TourPrice
        ELSE Tour.TourPrice - (Tour.TourPrice * Discount.Percentage / 100)
    END AS FinalTourPrice
FROM Tour
LEFT JOIN Discount ON Tour.DiscountID = Discount.DiscountID;

-- Revenue per tour from paid payments:
SELECT
    Tour.TourName,
    SUM(Payment.Amount) AS TourRevenue
FROM Tour
INNER JOIN Booking ON Tour.TourID = Booking.TourID
INNER JOIN Payment ON Booking.BookingID = Payment.BookingID
WHERE Payment.PayStatus = 'Paid'
GROUP BY Tour.TourID, Tour.TourName;

-- Booking counts by status:
SELECT Status, COUNT(*) AS TotalBookings
FROM Booking
GROUP BY Status;

-- =========================================================
-- 12. VIEWS (EXACTLY 4)
-- =========================================================

-- VIEW 1: Tour details:
CREATE VIEW v_TourDetails AS
SELECT
    Tour.TourID,
    Tour.TourName,
    Tour.Duration,
    Tour.TourPrice,
    Guide.GuideName,
    Hotel.HotelName,
    Vehicle.VehicleType
FROM Tour
LEFT JOIN Guide ON Tour.GuideID = Guide.GuideID
LEFT JOIN Hotel ON Tour.HotelID = Hotel.HotelID
LEFT JOIN Vehicle ON Tour.VehicleID = Vehicle.VehicleID;

-- VIEW 2: Customer booking report:
CREATE VIEW v_CustomerBookingReport AS
SELECT
    Customer.CustomerID,
    Customer.CustomerName,
    Customer.Email,
    Booking.BookingID,
    Tour.TourName,
    Booking.BookingDate,
    Booking.NumPersons,
    Booking.Status
FROM Customer
INNER JOIN Booking ON Customer.CustomerID = Booking.CustomerID
INNER JOIN Tour ON Booking.TourID = Tour.TourID;

-- VIEW 3: Payment report:
CREATE VIEW v_PaymentReport AS
SELECT
    Payment.PaymentID,
    Booking.BookingID,
    Customer.CustomerName,
    Tour.TourName,
    Payment.Amount,
    Payment.Method,
    Payment.PaymentDate,
    Payment.PayStatus
FROM Payment
INNER JOIN Booking ON Payment.BookingID = Booking.BookingID
INNER JOIN Customer ON Booking.CustomerID = Customer.CustomerID
INNER JOIN Tour ON Booking.TourID = Tour.TourID;

-- VIEW 4: Review report:
CREATE VIEW v_ReviewReport AS
SELECT
    Review.ReviewID,
    Customer.CustomerName,
    Tour.TourName,
    Review.ReviewRating,
    Review.Comment,
    Review.ReviewDate
FROM Review
INNER JOIN Customer ON Review.CustomerID = Customer.CustomerID
INNER JOIN Tour ON Review.TourID = Tour.TourID;

-- Display views:
SELECT * FROM v_TourDetails;
SELECT * FROM v_CustomerBookingReport;
SELECT * FROM v_PaymentReport;
SELECT * FROM v_ReviewReport;

-- =========================================================
-- 13. STORED PROCEDURES (EXACTLY 4)
-- =========================================================

DELIMITER //

-- PROCEDURE 1: Add a booking:
CREATE PROCEDURE AddBooking(
    IN p_BookingID INT,
    IN p_CustomerID INT,
    IN p_TourID INT,
    IN p_BookingDate DATE,
    IN p_NumPersons INT
)
BEGIN
    IF p_NumPersons <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Number of persons must be greater than zero';
    ELSE
        INSERT INTO Booking
        (BookingID, CustomerID, TourID, BookingDate, NumPersons, Status)
        VALUES
        (p_BookingID, p_CustomerID, p_TourID,
         p_BookingDate, p_NumPersons, 'Pending');
    END IF;
END //

-- PROCEDURE 2: Update booking status:
CREATE PROCEDURE UpdateBookingStatus(
    IN p_BookingID INT,
    IN p_Status VARCHAR(30)
)
BEGIN
    UPDATE Booking
    SET Status = p_Status
    WHERE BookingID = p_BookingID;
END //

-- PROCEDURE 3: Delete a booking and its payments:
CREATE PROCEDURE DeleteBooking(
    IN p_BookingID INT
)
BEGIN
    DELETE FROM Payment
    WHERE BookingID = p_BookingID;

    DELETE FROM Booking
    WHERE BookingID = p_BookingID;
END //

-- PROCEDURE 4: Search tours by name:
CREATE PROCEDURE SearchTours(
    IN p_TourName VARCHAR(60)
)
BEGIN
    SELECT *
    FROM Tour
    WHERE TourName LIKE p_TourName;
END //

DELIMITER ;

-- Procedure call examples (uncomment to test):
-- CALL AddBooking(405, 1002, 1, '2026-12-01', 2);
-- CALL UpdateBookingStatus(402, 'Confirmed');
-- CALL DeleteBooking(404);
-- CALL SearchTours('%Hunza%');

-- =========================================================
-- 14. SUBQUERIES (EXACTLY 4)
-- =========================================================

-- SUBQUERY 1: Tours priced above average:
SELECT *
FROM Tour
WHERE TourPrice > (
    SELECT AVG(TourPrice)
    FROM Tour
);

-- SUBQUERY 2: Customers who have made bookings:
SELECT *
FROM Customer
WHERE CustomerID IN (
    SELECT CustomerID
    FROM Booking
);

-- SUBQUERY 3: Tours that have never been booked:
SELECT *
FROM Tour
WHERE TourID NOT IN (
    SELECT TourID
    FROM Booking
);

-- SUBQUERY 4: Payments greater than average payment:
SELECT *
FROM Payment
WHERE Amount > (
    SELECT AVG(Amount)
    FROM Payment
);

-- =========================================================
-- 15. ADMIN DASHBOARD QUERIES
-- =========================================================

-- Total customers:
SELECT COUNT(*) AS TotalCustomers FROM Customer;

-- Total tours:
SELECT COUNT(*) AS TotalTours FROM Tour;

-- Total bookings:
SELECT COUNT(*) AS TotalBookings FROM Booking;

-- Confirmed bookings:
SELECT COUNT(*) AS ConfirmedBookings
FROM Booking
WHERE Status = 'Confirmed';

-- Pending bookings:
SELECT COUNT(*) AS PendingBookings
FROM Booking
WHERE Status = 'Pending';

-- Cancelled bookings:
SELECT COUNT(*) AS CancelledBookings
FROM Booking
WHERE Status = 'Cancelled';

-- Total paid revenue:
SELECT SUM(Amount) AS TotalRevenue
FROM Payment
WHERE PayStatus = 'Paid';

-- Popular tours (ranked by number of bookings):
SELECT
    Tour.TourName,
    COUNT(Booking.BookingID) AS TotalBookings
FROM Tour
LEFT JOIN Booking ON Tour.TourID = Booking.TourID
GROUP BY Tour.TourID, Tour.TourName
ORDER BY TotalBookings DESC;

-- Average rating per tour:
SELECT
    Tour.TourName,
    AVG(Review.ReviewRating) AS AverageRating
FROM Tour
LEFT JOIN Review ON Tour.TourID = Review.TourID
GROUP BY Tour.TourID, Tour.TourName;

-- =========================================================
-- 16. REPORT PAGE QUERIES
-- =========================================================

SELECT * FROM v_CustomerBookingReport;
SELECT * FROM v_TourDetails;
SELECT * FROM v_PaymentReport;
SELECT * FROM v_ReviewReport;

-- =========================================================
-- END OF TOUR MANAGEMENT SYSTEM DATABASE SCRIPT
-- =========================================================
