// ----- GLOBAL VARIABLES & INITIALIZATION -----

const defaultEvents = [
    { id: '1', name: 'TechFest 2024', date: '2024-11-15', category: 'Technical', location: 'Main Auditorium', price: 'Free', description: 'The biggest technical festival of the year. Join coding competitions, hackathons, and guest lectures.', image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80' },
    { id: '2', name: 'Cultural Night', date: '2024-12-05', category: 'Cultural', location: 'Open Ground', price: '₹150', description: 'Experience the diverse culture with music, dance, and drama performances by students.', image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80' },
    { id: '3', name: 'Inter-College Basketball', date: '2024-10-20', category: 'Sports', location: 'Sports Complex', price: 'Free', description: 'Cheer for your college team in this thrilling inter-college basketball tournament.', image: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=800&q=80' },
    { id: '4', name: 'AI & Machine Learning Workshop', date: '2024-11-01', category: 'Workshop', location: 'Lab 3', price: '₹300', description: 'Hands-on workshop on the basics of AI and building your first ML model.', image: 'https://images.unsplash.com/photo-1485796826113-174aa68fd81b?auto=format&fit=crop&w=800&q=80' },
    { id: '5', name: 'Annual Sports Meet', date: '2025-01-10', category: 'Sports', location: 'Athletics Track', price: 'Free', description: 'Track and field events, relay races, and much more.', image: 'https://images.unsplash.com/photo-1526676037777-05a232554f77?auto=format&fit=crop&w=800&q=80' }
];

document.addEventListener('DOMContentLoaded', () => {
    // Set current year in footer
    document.getElementById('current-year').textContent = new Date().getFullYear();

    // Initialize Local Storage data with version control to apply new image updates
    if (!localStorage.getItem('cb_events') || !localStorage.getItem('cb_events_v3')) {
        localStorage.setItem('cb_events', JSON.stringify(defaultEvents));
        localStorage.setItem('cb_events_v3', 'true');
    }
    if (!localStorage.getItem('cb_users')) {
        localStorage.setItem('cb_users', JSON.stringify([]));
    }
    if (!localStorage.getItem('cb_registrations')) {
        localStorage.setItem('cb_registrations', JSON.stringify([]));
    }

    // Setup Event Listeners
    setupEventListeners();

    // Check Authentication state
    checkAuth();

    // Handle initial route based on hash or default to home
    const hash = window.location.hash.replace('#', '') || 'home';
    navigateTo(hash);

    // Load events
    renderEvents();
});

function setupEventListeners() {
    // Navbar scroll effect
    window.addEventListener('scroll', () => {
        const nav = document.getElementById('navbar');
        if (window.scrollY > 50) {
            nav.classList.add('scrolled');
        } else {
            nav.classList.remove('scrolled');
        }
    });

    // Mobile Menu Toggle
    document.getElementById('mobile-toggle').addEventListener('click', () => {
        document.getElementById('nav-links').classList.toggle('active');
    });

    // Theme Toggle
    const themeBtn = document.getElementById('theme-toggle');
    themeBtn.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        const isDark = document.body.classList.contains('dark-mode');
        themeBtn.innerHTML = isDark ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
        localStorage.setItem('cb_theme', isDark ? 'dark' : 'light');
    });

    // Load saved theme
    if (localStorage.getItem('cb_theme') === 'dark') {
        document.body.classList.add('dark-mode');
        themeBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
    }

    // Forms
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('signup-form').addEventListener('submit', handleSignup);
    document.getElementById('admin-login-form').addEventListener('submit', handleAdminLogin);
    document.getElementById('admin-event-form').addEventListener('submit', handleAdminEventSubmit);
    document.getElementById('registration-form').addEventListener('submit', handleRegistrationSubmit);
    document.getElementById('contact-form').addEventListener('submit', (e) => {
        e.preventDefault();
        showLoader();
        setTimeout(() => {
            hideLoader();
            showToast('Message sent successfully! We will get back to you soon.', 'success');
            e.target.reset();
        }, 1500);
    });

    // Event Search and Filter
    document.getElementById('event-search').addEventListener('input', renderEvents);
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            filterBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            renderEvents();
        });
    });

    // Close modals when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.classList.add('hidden');
        }
    });
}

// ----- ROUTING & NAVIGATION -----

function navigateTo(pageId) {
    // Hide all sections
    document.querySelectorAll('.page-section').forEach(sec => {
        sec.classList.remove('active');
    });

    // Close mobile menu
    document.getElementById('nav-links').classList.remove('active');

    // Authentication Guard
    const currentUser = JSON.parse(localStorage.getItem('cb_currentUser'));

    if (pageId === 'events' && !currentUser) {
        showToast('Please login to view and explore events.', 'error');
        pageId = 'login';
    }

    if (pageId === 'admin-dashboard' && (!currentUser || currentUser.role !== 'admin')) {
        showToast('Unauthorized access. Admin login required.', 'error');
        pageId = 'admin-login';
    }

    // Show target section
    const targetSection = document.getElementById(`${pageId}-section`);
    if (targetSection) {
        targetSection.classList.add('active');
        window.location.hash = pageId;
        window.scrollTo(0, 0);
    } else {
        document.getElementById('home-section').classList.add('active');
        window.location.hash = 'home';
    }

    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('onclick') && link.getAttribute('onclick').includes(`'${pageId}'`)) {
            link.classList.add('active');
        }
    });

    // Specific page initializations
    if (pageId === 'admin-dashboard') {
        renderAdminDashboard();
    }
}

// ----- AUTHENTICATION LOGIC -----

function checkAuth() {
    const currentUser = JSON.parse(localStorage.getItem('cb_currentUser'));

    const guestLinks = document.querySelectorAll('.guest-only');
    const authLinks = document.querySelectorAll('.auth-required');
    const adminLinks = document.querySelectorAll('.admin-only');
    const userNameDisplay = document.getElementById('nav-user-name');

    if (currentUser) {
        guestLinks.forEach(el => el.classList.add('hidden'));

        if (userNameDisplay) {
            userNameDisplay.textContent = currentUser.name.split(' ')[0];
        }

        if (currentUser.role === 'admin') {
            authLinks.forEach(el => el.classList.remove('hidden'));
            adminLinks.forEach(el => el.classList.remove('hidden'));
        } else {
            authLinks.forEach(el => el.classList.remove('hidden'));
            adminLinks.forEach(el => el.classList.add('hidden'));
        }
    } else {
        guestLinks.forEach(el => el.classList.remove('hidden'));
        authLinks.forEach(el => el.classList.add('hidden'));
        adminLinks.forEach(el => el.classList.add('hidden'));
    }
}

function handleSignup(e) {
    e.preventDefault();
    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const college = document.getElementById('signup-college').value.trim();
    const password = document.getElementById('signup-password').value;
    const btn = document.getElementById('signup-submit-btn');
    const originalText = btn.textContent;

    const users = JSON.parse(localStorage.getItem('cb_users'));

    if (users.find(u => u.email === email)) {
        showToast('Email already registered. Please login.', 'error');
        return;
    }

    btn.textContent = 'Creating Account...';
    btn.disabled = true;
    showLoader();
    setTimeout(() => {
        users.push({ name, email, college, password, role: 'student' });
        localStorage.setItem('cb_users', JSON.stringify(users));
        hideLoader();
        btn.textContent = originalText;
        btn.disabled = false;
        showToast('Registration successful! Please login.', 'success');
        document.getElementById('signup-form').reset();
        navigateTo('login');
    }, 1000);
}

function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const btn = document.getElementById('login-submit-btn');
    const originalText = btn.textContent;

    btn.textContent = 'Authenticating...';
    btn.disabled = true;

    const users = JSON.parse(localStorage.getItem('cb_users'));
    const user = users.find(u => u.email === email && u.password === password);

    showLoader();
    setTimeout(() => {
        hideLoader();
        btn.textContent = originalText;
        btn.disabled = false;

        if (user) {
            const { password, ...userWithoutPassword } = user;
            localStorage.setItem('cb_currentUser', JSON.stringify(userWithoutPassword));
            checkAuth();
            showToast(`Welcome back, ${user.name}!`, 'success');
            document.getElementById('login-form').reset();
            navigateTo('events');
        } else {
            showToast('Invalid email or password.', 'error');
        }
    }, 800);
}

function handleAdminLogin(e) {
    e.preventDefault();
    const username = document.getElementById('admin-username').value.trim();
    const password = document.getElementById('admin-password').value;
    const btn = document.getElementById('admin-submit-btn');
    const originalText = btn.textContent;

    btn.textContent = 'Verifying...';
    btn.disabled = true;

    showLoader();
    setTimeout(() => {
        hideLoader();
        btn.textContent = originalText;
        btn.disabled = false;

        if (username === 'admin@campusbuzz.edu' && password === 'admin123') {
            const adminUser = { role: 'admin', name: 'Admin' };
            localStorage.setItem('cb_currentUser', JSON.stringify(adminUser));
            checkAuth();
            showToast('Admin access granted.', 'success');
            document.getElementById('admin-login-form').reset();
            navigateTo('admin-dashboard');
        } else {
            showToast('Invalid admin credentials.', 'error');
        }
    }, 800);
}

function logout() {
    showLoader();
    setTimeout(() => {
        hideLoader();
        localStorage.removeItem('cb_currentUser');
        checkAuth();
        showToast('Logged out successfully.', 'success');
        navigateTo('home');
    }, 500);
}

// ----- EVENTS DISPLAY & FILTERING -----

function renderEvents() {
    const eventsGrid = document.getElementById('events-grid');
    const noEventsMsg = document.getElementById('no-events-msg');
    eventsGrid.innerHTML = '';

    const events = JSON.parse(localStorage.getItem('cb_events')) || [];
    const searchTerm = document.getElementById('event-search').value.toLowerCase();
    const activeFilter = document.querySelector('.filter-btn.active').getAttribute('data-filter');

    const filteredEvents = events.filter(ev => {
        const matchesSearch = ev.name.toLowerCase().includes(searchTerm) || ev.location.toLowerCase().includes(searchTerm);
        const matchesFilter = activeFilter === 'All' || ev.category === activeFilter;
        return matchesSearch && matchesFilter;
    });

    if (filteredEvents.length === 0) {
        noEventsMsg.classList.remove('hidden');
    } else {
        noEventsMsg.classList.add('hidden');
        filteredEvents.forEach(ev => {
            const card = document.createElement('div');
            card.className = 'event-card glass-card';

            // Generate random gradient for placeholder image if no URL provided
            const gradientColors = [
                'linear-gradient(135deg, #4f46e5, #ec4899)',
                'linear-gradient(135deg, #10b981, #3b82f6)',
                'linear-gradient(135deg, #f59e0b, #ef4444)',
                'linear-gradient(135deg, #8b5cf6, #ec4899)'
            ];
            const randomGradient = gradientColors[ev.id % gradientColors.length] || gradientColors[0];

            const imageHtml = ev.image
                ? `<img src="${ev.image}" alt="${ev.name}">`
                : `<i class="fa-solid fa-calendar-star"></i>`;

            const imgStyle = ev.image ? '' : `style="background: ${randomGradient}"`;

            card.innerHTML = `
                <div class="event-img ${!ev.image ? 'placeholder' : ''}" ${imgStyle}>
                    ${imageHtml}
                    <span class="event-category-badge">${ev.category}</span>
                </div>
                <div class="event-card-body">
                    <h3>${ev.name}</h3>
                    <div class="event-details">
                        <p><i class="fa-solid fa-calendar text-primary"></i> ${formatDate(ev.date)}</p>
                        <p><i class="fa-solid fa-location-dot text-primary"></i> ${ev.location}</p>
                        <p class="event-price mt-2"><i class="fa-solid fa-tag"></i> ${ev.price}</p>
                    </div>
                    <button class="submit-btn outline-btn full-width" onclick="openEventModal('${ev.id}')">View Details</button>
                </div>
            `;
            eventsGrid.appendChild(card);
        });
    }
}

// ----- MODALS & REGISTRATION -----

function openEventModal(id) {
    const events = JSON.parse(localStorage.getItem('cb_events'));
    const event = events.find(e => e.id === id);
    if (!event) return;

    document.getElementById('modal-title').textContent = event.name;
    document.getElementById('modal-category').textContent = event.category;
    document.getElementById('modal-date').textContent = formatDate(event.date);
    document.getElementById('modal-location').textContent = event.location;
    document.getElementById('modal-price').textContent = event.price;
    document.getElementById('modal-desc').textContent = event.description;

    const regBtn = document.getElementById('modal-register-btn');
    regBtn.onclick = () => openRegistrationModal(id);

    document.getElementById('event-modal').classList.remove('hidden');
}

function openRegistrationModal(id) {
    document.getElementById('event-modal').classList.add('hidden');

    const events = JSON.parse(localStorage.getItem('cb_events'));
    const event = events.find(e => e.id === id);
    const currentUser = JSON.parse(localStorage.getItem('cb_currentUser'));

    if (!currentUser) {
        showToast('Please login to register.', 'error');
        navigateTo('login');
        return;
    }

    // Check if already registered
    const registrations = JSON.parse(localStorage.getItem('cb_registrations'));
    const alreadyRegistered = registrations.find(r => r.eventId === id && r.userEmail === currentUser.email);

    if (alreadyRegistered) {
        showToast('You are already registered for this event.', 'warning');
        return;
    }

    document.getElementById('reg-event-id').value = id;
    document.getElementById('reg-event-name').textContent = event.name;
    document.getElementById('reg-amount').textContent = event.price;

    // Auto-fill user details
    document.getElementById('reg-name').value = currentUser.name;
    document.getElementById('reg-email').value = currentUser.email;
    document.getElementById('reg-college').value = currentUser.college;
    document.getElementById('reg-phone').value = '';

    // Handle payment section visibility
    const paymentSection = document.querySelector('.payment-section');
    if (event.price.toLowerCase() === 'free' || event.price === '0') {
        paymentSection.classList.add('hidden');
        document.getElementById('confirm-pay-btn').textContent = 'Confirm Registration';
    } else {
        paymentSection.classList.remove('hidden');
        document.getElementById('confirm-pay-btn').textContent = `Pay ${event.price} & Confirm`;
    }

    document.getElementById('registration-modal').classList.remove('hidden');
}

function handleRegistrationSubmit(e) {
    e.preventDefault();

    const eventId = document.getElementById('reg-event-id').value;
    const phone = document.getElementById('reg-phone').value;
    const currentUser = JSON.parse(localStorage.getItem('cb_currentUser'));

    const events = JSON.parse(localStorage.getItem('cb_events'));
    const event = events.find(ev => ev.id === eventId);

    const isPaid = event.price.toLowerCase() !== 'free' && event.price !== '0';
    let paymentMethod = 'none';
    if (isPaid) {
        paymentMethod = document.querySelector('input[name="payment"]:checked').value;
    }

    showLoader();

    // Simulate payment processing if paid
    const delay = isPaid ? 2000 : 800;

    setTimeout(() => {
        const registrations = JSON.parse(localStorage.getItem('cb_registrations'));
        registrations.push({
            id: 'REG' + Date.now(),
            eventId,
            eventName: event.name,
            userEmail: currentUser.email,
            userName: currentUser.name,
            phone,
            college: currentUser.college,
            date: new Date().toISOString(),
            status: 'confirmed',
            paymentMethod
        });

        localStorage.setItem('cb_registrations', JSON.stringify(registrations));

        hideLoader();
        closeModal('registration-modal');

        if (isPaid) {
            showToast('Payment Successful! Registration Confirmed.', 'success');
        } else {
            showToast('Registration Confirmed!', 'success');
        }

    }, delay);
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}

// ----- ADMIN DASHBOARD -----

function renderAdminDashboard() {
    const events = JSON.parse(localStorage.getItem('cb_events')) || [];
    const registrations = JSON.parse(localStorage.getItem('cb_registrations')) || [];

    document.getElementById('stat-total-events').textContent = events.length;
    document.getElementById('stat-total-regs').textContent = registrations.length;

    const tbody = document.getElementById('admin-events-tbody');
    tbody.innerHTML = '';

    if (events.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No events found. Add one!</td></tr>';
        return;
    }

    events.forEach(ev => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${ev.name}</strong></td>
            <td>${formatDate(ev.date)}</td>
            <td><span class="category-badge">${ev.category}</span></td>
            <td>${ev.location}</td>
            <td>${ev.price}</td>
            <td>
                <div class="action-btns">
                    <button class="btn-icon edit" onclick="editEvent('${ev.id}')" title="Edit"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-icon delete" onclick="deleteEvent('${ev.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function openAddEventModal() {
    document.getElementById('admin-event-form').reset();
    document.getElementById('edit-event-id').value = '';
    document.getElementById('admin-modal-title').textContent = 'Add New Event';
    document.getElementById('admin-event-modal').classList.remove('hidden');
}

function editEvent(id) {
    const events = JSON.parse(localStorage.getItem('cb_events'));
    const event = events.find(e => e.id === id);
    if (!event) return;

    document.getElementById('edit-event-id').value = event.id;
    document.getElementById('manage-name').value = event.name;
    document.getElementById('manage-date').value = event.date;
    document.getElementById('manage-category').value = event.category;
    document.getElementById('manage-location').value = event.location;
    document.getElementById('manage-price').value = event.price;
    document.getElementById('manage-desc').value = event.description;
    document.getElementById('manage-image').value = event.image || '';

    document.getElementById('admin-modal-title').textContent = 'Edit Event';
    document.getElementById('admin-event-modal').classList.remove('hidden');
}

function handleAdminEventSubmit(e) {
    e.preventDefault();

    const id = document.getElementById('edit-event-id').value;
    const name = document.getElementById('manage-name').value.trim();
    const date = document.getElementById('manage-date').value;
    const category = document.getElementById('manage-category').value;
    const location = document.getElementById('manage-location').value.trim();
    const price = document.getElementById('manage-price').value.trim();
    const description = document.getElementById('manage-desc').value.trim();
    const image = document.getElementById('manage-image').value.trim();

    const events = JSON.parse(localStorage.getItem('cb_events'));

    showLoader();
    setTimeout(() => {
        if (id) {
            // Edit existing
            const index = events.findIndex(ev => ev.id === id);
            if (index !== -1) {
                events[index] = { ...events[index], name, date, category, location, price, description, image };
                showToast('Event updated successfully.', 'success');
            }
        } else {
            // Add new
            const newEvent = {
                id: Date.now().toString(),
                name, date, category, location, price, description, image
            };
            events.push(newEvent);
            showToast('Event added successfully.', 'success');
        }

        localStorage.setItem('cb_events', JSON.stringify(events));
        renderAdminDashboard();
        renderEvents(); // Update public view too
        closeModal('admin-event-modal');
        hideLoader();
    }, 600);
}

function deleteEvent(id) {
    if (confirm('Are you sure you want to delete this event? This action cannot be undone.')) {
        let events = JSON.parse(localStorage.getItem('cb_events'));
        events = events.filter(e => e.id !== id);
        localStorage.setItem('cb_events', JSON.stringify(events));

        // Optionally, remove related registrations
        let registrations = JSON.parse(localStorage.getItem('cb_registrations'));
        registrations = registrations.filter(r => r.eventId !== id);
        localStorage.setItem('cb_registrations', JSON.stringify(registrations));

        renderAdminDashboard();
        renderEvents();
        showToast('Event deleted successfully.', 'success');
    }
}

// ----- UTILITIES -----

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icon = type === 'success' ? 'fa-circle-check' : (type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-info');

    toast.innerHTML = `
        <i class="fa-solid ${icon}"></i>
        <span>${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => {
            container.removeChild(toast);
        }, 300);
    }, 3000);
}

function showLoader() {
    document.getElementById('loader').classList.remove('hidden');
}

function hideLoader() {
    document.getElementById('loader').classList.add('hidden');
}

function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

function togglePassword(inputId, iconElement) {
    const input = document.getElementById(inputId);
    if (input.type === 'password') {
        input.type = 'text';
        iconElement.classList.remove('fa-eye');
        iconElement.classList.add('fa-eye-slash');
    } else {
        input.type = 'password';
        iconElement.classList.remove('fa-eye-slash');
        iconElement.classList.add('fa-eye');
    }
}