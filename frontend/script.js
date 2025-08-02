// Main website JavaScript

// Mobile menu toggle
document.addEventListener('DOMContentLoaded', function () {
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');

    if (hamburger) {
        hamburger.addEventListener('click', function () {
            navMenu.classList.toggle('active');
        });
    }

    // Smooth scrolling for navigation links
    const navLinks = document.querySelectorAll('a[href^="#"]');
    navLinks.forEach(link => {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetSection = document.querySelector(targetId);

            if (targetSection) {
                targetSection.scrollIntoView({
                    behavior: 'smooth'
                });
            }
        });
    });

    // Modal functionality
    const modals = document.querySelectorAll('.modal');
    const closeButtons = document.querySelectorAll('.close');

    closeButtons.forEach(button => {
        button.addEventListener('click', function () {
            const modal = this.closest('.modal');
            modal.style.display = 'none';
        });
    });

    // Close modal when clicking outside
    window.addEventListener('click', function (e) {
        modals.forEach(modal => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    });

    // Form submissions
    const contactForm = document.querySelector('.contact-form');
    if (contactForm) {
        contactForm.addEventListener('submit', function (e) {
            e.preventDefault();
            alert('Thank you for your message! We will get back to you soon.');
            this.reset();
        });
    }

    // Modal forms
    const bookRideForm = document.getElementById('bookRideForm');
    const rentVehicleForm = document.getElementById('rentVehicleForm');

    if (bookRideForm) {
        bookRideForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            await handleRideBooking(this);
        });
    }

    if (rentVehicleForm) {
        rentVehicleForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            await handleVehicleRental(this);
        });
    }

    // Handle other modal forms (contact form, etc.)
    const otherModalForms = document.querySelectorAll('.modal-form:not(#bookRideForm):not(#rentVehicleForm)');
    otherModalForms.forEach(form => {
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            alert('Request submitted successfully! We will contact you shortly.');
            const modal = this.closest('.modal');
            modal.style.display = 'none';
            this.reset();
        });
    });

    // Counter animation for stats
    const statNumbers = document.querySelectorAll('.stat-item h3');
    const observerOptions = {
        threshold: 0.5,
        rootMargin: '0px 0px -100px 0px'
    };

    const observer = new IntersectionObserver(function (entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounter(entry.target);
            }
        });
    }, observerOptions);

    statNumbers.forEach(stat => {
        observer.observe(stat);
    });
});

// Open modal function
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
    }
}

// Counter animation function
function animateCounter(element) {
    const target = parseInt(element.textContent.replace(/[^0-9]/g, ''));
    const duration = 2000;
    const step = target / (duration / 16);
    let current = 0;

    const timer = setInterval(() => {
        current += step;
        if (current >= target) {
            current = target;
            clearInterval(timer);
        }

        // Format the number based on original text
        const originalText = element.textContent;
        if (originalText.includes('+')) {
            element.textContent = Math.floor(current).toLocaleString() + '+';
        } else if (originalText.includes('%')) {
            element.textContent = Math.floor(current) + '%';
        } else if (originalText.includes('kg')) {
            element.textContent = Math.floor(current) + ' kg';
        } else {
            element.textContent = Math.floor(current).toLocaleString();
        }
    }, 16);
}

// Navbar scroll effect
window.addEventListener('scroll', function () {
    const navbar = document.querySelector('.navbar');
    if (window.scrollY > 100) {
        navbar.style.backgroundColor = 'rgba(255, 255, 255, 0.95)';
        navbar.style.backdropFilter = 'blur(10px)';
    } else {
        navbar.style.backgroundColor = 'white';
        navbar.style.backdropFilter = 'none';
    }
});

// Booking form enhancements
document.addEventListener('DOMContentLoaded', function () {
    // Schedule booking toggle
    const bookingTypeRadios = document.querySelectorAll('input[name="booking-type"]');
    const scheduleTimeDiv = document.querySelector('.schedule-time');

    bookingTypeRadios.forEach(radio => {
        radio.addEventListener('change', function () {
            if (this.value === 'later') {
                scheduleTimeDiv.style.display = 'block';
            } else {
                scheduleTimeDiv.style.display = 'none';
            }
        });
    });
});

// API Configuration
const API_BASE_URL = 'http://localhost:5001/api'; // Change to your backend URL

// FOR TESTING ONLY - Set test token
function setTestToken() {
    const testToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY4ODVjNjRjZTBmZGJhNTIwNWQyYmM1MyIsImVtYWlsIjoidGVzdDJAZXhhbXBsZS5jb20iLCJ1c2VyVHlwZSI6InVzZXIiLCJpYXQiOjE3NTM1OTc1MTYsImV4cCI6MTc1NDIwMjMxNn0.28J6239xUL5thFbBRbBWJZeUVieSOiCvAlXzQUaz0XI";
    localStorage.setItem('token', testToken);
    console.log('Test token set in localStorage');
}

// Call this function to set test token (REMOVE IN PRODUCTION)
window.setTestToken = setTestToken;

// Handle ride booking
async function handleRideBooking(form) {
    const formData = new FormData(form);

    // Format data according to API expectations
    const bookingData = {
        pickup: {
            address: formData.get('pickupLocation'),
            coordinates: {
                latitude: 12.9716, // Default coordinates (Bangalore)
                longitude: 77.5946
            }
        },
        destination: {
            address: formData.get('destination'),
            coordinates: {
                latitude: 12.9716 + Math.random() * 0.1, // Random nearby coordinates
                longitude: 77.5946 + Math.random() * 0.1
            }
        },
        vehicleType: formData.get('vehicleType'),
        scheduledTime: formData.get('scheduledTime')
    };

    try {
        // Check if user is logged in
        const token = localStorage.getItem('token');

        if (!token) {
            alert('Please login first to book a ride.');
            window.location.href = 'auth.html?type=user&mode=signin';
            return;
        }

        const response = await fetch(`${API_BASE_URL}/rides/book`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(bookingData)
        });

        const result = await response.json();

        if (response.ok) {
            alert(`Ride booked successfully! 
Pickup: ${result.data.ride.pickup.address}
Destination: ${result.data.ride.destination.address}
Vehicle: ${result.data.ride.vehicleType}
Fare: ₹${result.data.ride.fare.finalAmount}
OTP: ${result.data.ride.otp.code}`);
            form.reset();
            const modal = form.closest('.modal');
            modal.style.display = 'none';
        } else {
            alert(`Error: ${result.message || 'Failed to book ride'}`);
        }
    } catch (error) {
        console.error('Error booking ride:', error);
        alert('Network error. Please try again later.');
    }
}

// Handle vehicle rental
async function handleVehicleRental(form) {
    const formData = new FormData(form);
    const rentalData = {
        vehicleType: formData.get('vehicleType'),
        duration: formData.get('duration'),
        startDate: formData.get('startDate'),
        location: formData.get('location')
    };

    try {
        // Check if user is logged in
        const token = localStorage.getItem('token');
        if (!token) {
            alert('Please login first to rent a vehicle.');
            window.location.href = 'auth.html?type=user&mode=signin';
            return;
        }

        // For now, we'll store rental requests in localStorage until rental API is implemented
        const existingRentals = JSON.parse(localStorage.getItem('vehicleRentals') || '[]');
        const newRental = {
            id: Date.now(),
            ...rentalData,
            timestamp: new Date().toISOString(),
            status: 'pending'
        };

        existingRentals.push(newRental);
        localStorage.setItem('vehicleRentals', JSON.stringify(existingRentals));

        alert('Vehicle rental request submitted successfully! We will contact you shortly with available options.');
        form.reset();
        const modal = form.closest('.modal');
        modal.style.display = 'none';

        // TODO: Replace this with actual API call when rental endpoints are implemented
        // const response = await fetch(`${API_BASE_URL}/rentals/book`, {
        //     method: 'POST',
        //     headers: {
        //         'Content-Type': 'application/json',
        //         'Authorization': `Bearer ${token}`
        //     },
        //     body: JSON.stringify(rentalData)
        // });

    } catch (error) {
        console.error('Error submitting rental request:', error);
        alert('Network error. Please try again later.');
    }
}
