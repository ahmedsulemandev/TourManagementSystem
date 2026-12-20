-- Create-only schema initializer for the new hosted MountainMate database.
-- This file mirrors the existing Tourdb_Final table definitions without DROP,
-- ALTER, seed data, views, or procedures. It is safe to rerun on this deployment.

CREATE TABLE IF NOT EXISTS `User` (
    UserID INT PRIMARY KEY AUTO_INCREMENT,
    Email VARCHAR(60) NOT NULL UNIQUE,
    PasswordHash VARCHAR(255) NOT NULL,
    Role ENUM('Admin','Staff','Customer') NOT NULL,
    IsActive BOOLEAN DEFAULT TRUE,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS Customer (
    CustomerID INT PRIMARY KEY,
    CustomerName VARCHAR(50),
    CustomerPhone VARCHAR(20),
    Email VARCHAR(60),
    City VARCHAR(50),
    UserID INT UNIQUE,
    FOREIGN KEY (UserID) REFERENCES `User`(UserID)
);

CREATE TABLE IF NOT EXISTS Staff (
    StaffID INT PRIMARY KEY AUTO_INCREMENT,
    UserID INT NOT NULL UNIQUE,
    StaffName VARCHAR(50),
    StaffPhone VARCHAR(20),
    FOREIGN KEY (UserID) REFERENCES `User`(UserID)
);

CREATE TABLE IF NOT EXISTS Guide (
    GuideID INT PRIMARY KEY,
    GuideName VARCHAR(50),
    GuidePhone VARCHAR(20)
);

CREATE TABLE IF NOT EXISTS GuideLanguage (
    GuideID INT,
    Language VARCHAR(30),
    PRIMARY KEY (GuideID, Language),
    FOREIGN KEY (GuideID) REFERENCES Guide(GuideID)
);

CREATE TABLE IF NOT EXISTS Hotel (
    HotelID INT PRIMARY KEY,
    HotelName VARCHAR(60),
    City VARCHAR(50),
    HotelRating DECIMAL(2,1)
);

CREATE TABLE IF NOT EXISTS RoomTypePrice (
    HotelID INT,
    RoomType VARCHAR(30),
    RoomPrice DECIMAL(10,2),
    PRIMARY KEY (HotelID, RoomType),
    FOREIGN KEY (HotelID) REFERENCES Hotel(HotelID)
);

CREATE TABLE IF NOT EXISTS Room (
    RoomID INT PRIMARY KEY,
    HotelID INT NOT NULL,
    RoomType VARCHAR(30) NOT NULL,
    Availability VARCHAR(20),
    FOREIGN KEY (HotelID, RoomType)
        REFERENCES RoomTypePrice(HotelID, RoomType)
);

CREATE TABLE IF NOT EXISTS Driver (
    DriverID INT PRIMARY KEY,
    DriverName VARCHAR(50),
    DriverPhone VARCHAR(20)
);

CREATE TABLE IF NOT EXISTS Vehicle (
    VehicleID INT PRIMARY KEY,
    VehicleType VARCHAR(40),
    Seats INT,
    DriverID INT,
    FOREIGN KEY (DriverID) REFERENCES Driver(DriverID)
);

CREATE TABLE IF NOT EXISTS Destination (
    DestID INT PRIMARY KEY,
    DestName VARCHAR(60),
    Region VARCHAR(50)
);

CREATE TABLE IF NOT EXISTS Discount (
    DiscountID INT PRIMARY KEY,
    DiscountTitle VARCHAR(60),
    Percentage DECIMAL(5,2),
    StartDate DATE,
    EndDate DATE
);

CREATE TABLE IF NOT EXISTS Tour (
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

CREATE TABLE IF NOT EXISTS TourDestination (
    TourID INT,
    DestID INT,
    VisitOrder INT,
    PRIMARY KEY (TourID, DestID),
    FOREIGN KEY (TourID) REFERENCES Tour(TourID),
    FOREIGN KEY (DestID) REFERENCES Destination(DestID)
);

CREATE TABLE IF NOT EXISTS Booking (
    BookingID INT PRIMARY KEY,
    CustomerID INT NOT NULL,
    TourID INT NOT NULL,
    BookingDate DATE,
    NumPersons INT,
    Status VARCHAR(30),
    FOREIGN KEY (CustomerID) REFERENCES Customer(CustomerID),
    FOREIGN KEY (TourID) REFERENCES Tour(TourID)
);

CREATE TABLE IF NOT EXISTS Payment (
    PaymentID INT PRIMARY KEY,
    BookingID INT NOT NULL,
    Amount DECIMAL(10,2),
    Method VARCHAR(30),
    PaymentDate DATE,
    PayStatus VARCHAR(30),
    FOREIGN KEY (BookingID) REFERENCES Booking(BookingID)
);

CREATE TABLE IF NOT EXISTS Review (
    ReviewID INT PRIMARY KEY,
    CustomerID INT NOT NULL,
    TourID INT NOT NULL,
    ReviewRating INT,
    Comment TEXT,
    ReviewDate DATE,
    FOREIGN KEY (CustomerID) REFERENCES Customer(CustomerID),
    FOREIGN KEY (TourID) REFERENCES Tour(TourID)
);

