// Admin Dashboard JavaScript

document.addEventListener('DOMContentLoaded', function () {
    // Sidebar navigation
    const navLinks = document.querySelectorAll('.nav-link');
    const contentSections = document.querySelectorAll('.content-section');
    const pageTitle = document.getElementById('page-title');

    navLinks.forEach(link => {
        link.addEventListener('click', function (e) {
            e.preventDefault();

            // Remove active class from all links and sections
            navLinks.forEach(l => l.classList.remove('active'));
            contentSections.forEach(s => s.classList.remove('active'));

            // Add active class to clicked link
            this.classList.add('active');

            // Show corresponding section
            const sectionId = this.getAttribute('data-section');
            const targetSection = document.getElementById(sectionId);
            if (targetSection) {
                targetSection.classList.add('active');

                // Update page title
                const linkText = this.textContent.trim();
                pageTitle.textContent = linkText;
            }
        });
    });

    // Sidebar toggle for mobile
    const sidebarToggle = document.querySelector('.sidebar-toggle');
    const sidebar = document.querySelector('.sidebar');

    if (sidebarToggle) {
        sidebarToggle.addEventListener('click', function () {
            sidebar.classList.toggle('active');
        });
    }

    // Close sidebar when clicking outside on mobile
    document.addEventListener('click', function (e) {
        if (window.innerWidth <= 768) {
            if (!sidebar.contains(e.target) && !sidebarToggle.contains(e.target)) {
                sidebar.classList.remove('active');
            }
        }
    });

    // Data table interactions
    const tableRows = document.querySelectorAll('.data-table tbody tr');
    tableRows.forEach(row => {
        row.addEventListener('click', function () {
            // Remove selection from other rows
            tableRows.forEach(r => r.classList.remove('selected'));
            // Add selection to clicked row
            this.classList.add('selected');
        });
    });

    // Search functionality
    const searchInputs = document.querySelectorAll('input[type="text"][placeholder*="Search"]');
    searchInputs.forEach(input => {
        input.addEventListener('input', function () {
            const searchTerm = this.value.toLowerCase();
            const table = this.closest('.content-section').querySelector('.data-table tbody');

            if (table) {
                const rows = table.querySelectorAll('tr');
                rows.forEach(row => {
                    const text = row.textContent.toLowerCase();
                    if (text.includes(searchTerm)) {
                        row.style.display = '';
                    } else {
                        row.style.display = 'none';
                    }
                });
            }
        });
    });

    // Filter functionality
    const filterSelects = document.querySelectorAll('.filter-select');
    filterSelects.forEach(select => {
        select.addEventListener('change', function () {
            // Add filter logic here
            console.log('Filter changed:', this.value);
        });
    });

    // Settings form submissions
    const settingsForms = document.querySelectorAll('.settings-form');
    settingsForms.forEach(form => {
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            window.showNotification('Settings updated successfully!', 'success');
        });
    });

    // Notification system
    function showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;

        // Style the notification
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            color: white;
            font-weight: 500;
            z-index: 10000;
            transform: translateX(100%);
            transition: transform 0.3s ease;
        `;

        // Set background color based on type
        switch (type) {
            case 'success':
                notification.style.backgroundColor = '#28a745';
                break;
            case 'error':
                notification.style.backgroundColor = '#dc3545';
                break;
            case 'warning':
                notification.style.backgroundColor = '#ffc107';
                notification.style.color = '#000';
                break;
            default:
                notification.style.backgroundColor = '#17a2b8';
        }

        document.body.appendChild(notification);

        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);

        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }

    // Make showNotification globally available
    window.showNotification = showNotification;

    // Chart placeholder interactions
    const chartPlaceholders = document.querySelectorAll('.chart-placeholder');
    chartPlaceholders.forEach(placeholder => {
        placeholder.addEventListener('click', function () {
            window.showNotification('Chart functionality would be implemented here', 'info');
        });
    });

    // Stats cards animation
    const statCards = document.querySelectorAll('.stat-card');
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function (entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.transform = 'translateY(0)';
                entry.target.style.opacity = '1';
            }
        });
    }, observerOptions);

    statCards.forEach(card => {
        card.style.transform = 'translateY(20px)';
        card.style.opacity = '0';
        card.style.transition = 'transform 0.6s ease, opacity 0.6s ease';
        observer.observe(card);
    });
});

// Approval functions
function approveRider(riderName) {
    if (confirm(`Are you sure you want to approve ${riderName}?`)) {
        window.showNotification(`${riderName} has been approved successfully!`, 'success');
        // Here you would make an API call to approve the rider

        // Remove the approval card (simulate)
        setTimeout(() => {
            const approvalCards = document.querySelectorAll('.approval-card');
            approvalCards.forEach(card => {
                if (card.textContent.includes(riderName)) {
                    card.style.transform = 'translateX(100%)';
                    card.style.opacity = '0';
                    setTimeout(() => {
                        card.remove();
                        updatePendingCount();
                    }, 300);
                }
            });
        }, 1000);
    }
}

function rejectRider(riderName) {
    const reason = prompt(`Please provide a reason for rejecting ${riderName}:`);
    if (reason) {
        window.showNotification(`${riderName} has been rejected.`, 'warning');
        // Here you would make an API call to reject the rider

        // Remove the approval card (simulate)
        setTimeout(() => {
            const approvalCards = document.querySelectorAll('.approval-card');
            approvalCards.forEach(card => {
                if (card.textContent.includes(riderName)) {
                    card.style.transform = 'translateX(-100%)';
                    card.style.opacity = '0';
                    setTimeout(() => {
                        card.remove();
                        updatePendingCount();
                    }, 300);
                }
            });
        }, 1000);
    }
}

function updatePendingCount() {
    const remainingCards = document.querySelectorAll('.approval-card').length;
    const badge = document.querySelector('.section-header .badge');
    if (badge) {
        badge.textContent = `${remainingCards} Pending`;
    }

    // Update notification count
    const notificationCount = document.querySelector('.notification-count');
    if (notificationCount && remainingCards > 0) {
        notificationCount.textContent = remainingCards;
    }
}

// Export data functionality
function exportData(type) {
    window.showNotification(`Exporting ${type} data...`, 'info');
    // Simulate export process
    setTimeout(() => {
        window.showNotification(`${type} data exported successfully!`, 'success');
    }, 2000);
}

// Bulk actions
function selectAllRows() {
    const checkboxes = document.querySelectorAll('.data-table input[type="checkbox"]');
    checkboxes.forEach(checkbox => {
        checkbox.checked = true;
    });
}

function bulkAction(action) {
    const selectedRows = document.querySelectorAll('.data-table input[type="checkbox"]:checked');
    if (selectedRows.length === 0) {
        window.showNotification('Please select at least one item', 'warning');
        return;
    }

    if (confirm(`Are you sure you want to ${action} ${selectedRows.length} selected items?`)) {
        window.showNotification(`${action} applied to ${selectedRows.length} items`, 'success');
        // Here you would make API calls for bulk actions
    }
}

// Real-time updates simulation
function simulateRealTimeUpdates() {
    setInterval(() => {
        // Randomly update some stats
        const statNumbers = document.querySelectorAll('.stat-info h3');
        statNumbers.forEach(stat => {
            if (Math.random() > 0.95) { // 5% chance to update
                const currentValue = parseInt(stat.textContent.replace(/[^0-9]/g, ''));
                const change = Math.floor(Math.random() * 10) - 5; // -5 to +5
                const newValue = Math.max(0, currentValue + change);

                if (stat.textContent.includes('₹')) {
                    stat.textContent = `₹${newValue.toLocaleString()}`;
                } else {
                    stat.textContent = newValue.toLocaleString();
                }

                // Add a subtle animation
                stat.style.transform = 'scale(1.1)';
                setTimeout(() => {
                    stat.style.transform = 'scale(1)';
                }, 200);
            }
        });
    }, 10000); // Update every 10 seconds
}

// Initialize real-time updates
document.addEventListener('DOMContentLoaded', function () {
    setTimeout(simulateRealTimeUpdates, 5000); // Start after 5 seconds
});
