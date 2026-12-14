CREATE DATABASE IF NOT EXISTS voting_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE voting_db;

-- Electoral roll
CREATE TABLE voters (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(120) UNIQUE NOT NULL,
  epic VARCHAR(10) UNIQUE,                 -- Voter ID (3 letters + 7 digits)
  age INT,
  residence VARCHAR(200),
  constituency VARCHAR(60),
  password VARCHAR(100) NOT NULL,
  role ENUM('voter','admin') DEFAULT 'voter',
  has_voted BOOLEAN DEFAULT FALSE,
  receipt VARCHAR(20),                     -- proof of voting (does NOT reveal choice)
  voted_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Candidates, with default values for the "profile" fields
CREATE TABLE candidates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  party VARCHAR(100) DEFAULT 'Independent',
  symbol VARCHAR(10) DEFAULT '🗳️',
  constituency VARCHAR(60) NOT NULL,
  age INT NULL,
  education VARCHAR(100) DEFAULT 'Not declared',
  occupation VARCHAR(100) DEFAULT 'Not declared',
  about TEXT,
  manifesto TEXT
);

-- Secret ballot: no voter_id here. candidate_id NULL = NOTA
CREATE TABLE votes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  candidate_id INT NULL,
  constituency VARCHAR(60) NOT NULL,
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE
);

CREATE TABLE settings (k VARCHAR(30) PRIMARY KEY, v VARCHAR(30));
INSERT INTO settings VALUES ('election_open','1');

INSERT INTO candidates (name,party,symbol,constituency,age,education,occupation,about,manifesto) VALUES
('Aarav Sharma','Progress Alliance','🌳','Hyderabad',45,'MBA','Social Entrepreneur','Founded a youth skilling NGO and has served 10 years as a ward councillor.','Better public transport, clean lakes and 24x7 libraries.'),
('Meera Reddy','Unity Front','🚲','Hyderabad',39,'LLB','Advocate','Practising lawyer known for free legal-aid camps for women and senior citizens.','Transparent budgets, safer streets and women helpdesks.'),
('Rohan Verma','Future Forward','🔔','Hyderabad',33,'B.Tech','Software Engineer','First-time candidate from the IT sector focused on jobs and startups.','Startup incubators, free Wi-Fi zones and skill centres.'),
('Kavya Rao','Progress Alliance','🌳','Secunderabad',41,'MBBS, MD','Doctor','Runs a charity clinic and has led health camps in 50+ colonies.','Affordable healthcare and upgraded government hospitals.'),
('Imran Khan','Unity Front','🚲','Secunderabad',50,'B.Com','Businessman','Local trader leader with 20 years in small-business welfare.','Support for small traders and better markets.'),
('Suresh Naidu','Citizens Voice','🏠','Chevella',58,'M.Sc Agriculture','Farmer','Progressive farmer and cooperative society president.','Irrigation, fair crop prices and rural roads.'),
('Lakshmi Devi','Future Forward','🔔','Chevella',36,'B.Ed','Teacher','Government school teacher turned education activist.','Smart classrooms and rural scholarships.'),
('Vikram Singh','Progress Alliance','🌳','Malkajgiri',47,'B.Tech','Civil Engineer','Infrastructure planner who has delivered flyovers and drainage projects.','Traffic decongestion and storm-water drains.'),
('Anjali Menon','Citizens Voice','🏠','Malkajgiri',35,'M.A. Sociology','Social Worker','Community organiser working on housing and sanitation.','Affordable housing and clean neighbourhoods.');

-- Officer activity log (official audit trail)
CREATE TABLE audit_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  actor VARCHAR(100),
  action VARCHAR(200),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
