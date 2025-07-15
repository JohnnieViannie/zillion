-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Dec 17, 2024 at 02:28 PM
-- Server version: 10.6.20-MariaDB-cll-lve
-- PHP Version: 7.4.33

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `zillionc_zillion`
--

-- --------------------------------------------------------

--
-- Table structure for table `pay_loan`
--

CREATE TABLE `pay_loan` (
  `id` int(255) NOT NULL,
  `user_id` int(255) NOT NULL,
  `loan_id` int(255) NOT NULL,
  `amount` int(255) NOT NULL,
  `created` varchar(250) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;

--
-- Dumping data for table `pay_loan`
--

INSERT INTO `pay_loan` (`id`, `user_id`, `loan_id`, `amount`, `created`) VALUES
(1, 26, 6, 8000, '22:10:2024'),
(2, 26, 6, 40000, '27:10:2024');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `pay_loan`
--
ALTER TABLE `pay_loan`
  ADD PRIMARY KEY (`id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `pay_loan`
--
ALTER TABLE `pay_loan`
  MODIFY `id` int(255) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=55;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
