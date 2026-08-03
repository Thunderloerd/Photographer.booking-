// Aura Studios - Photographer Booking App Logic

// Global Application State
let appState = {
    // UI Elements
    bookingModal: null,
    bookingsDrawer: null,
    drawerOverlay: null,
    
    // Booking Form Wizard State
    currentStep: 1,
    selectedArtist: null,
    selectedPackage: null,
    selectedPackagePrice: 0,
    selectedDate: null, // Date object
    selectedTime: null,
    rescheduleBookingId: null, // Set if user is rescheduling an existing booking
    
    // Calendar Navigation State
    currentCalendarYear: new Date().getFullYear(),
    currentCalendarMonth: new Date().getMonth(), // 0-indexed
    
    // Database (Local Storage)
    bookings: []
};

// Artist and Package Display Names Map
const ARTIST_MAP = {
    'aria': { name: 'Aria Vance', specialty: 'Fashion & Editorial' },
    'marcus': { name: 'Marcus Thorne', specialty: 'Weddings & Couples' },
    'elena': { name: 'Elena Rostova', specialty: 'Fine Art & Landscape' }
};

const PACKAGE_MAP = {
    'silver': { name: 'Silver Package', price: 450, duration: '1 Hour' },
    'gold': { name: 'Gold Package', price: 850, duration: '2.5 Hours' },
    'platinum': { name: 'Platinum Package', price: 1500, duration: 'Full Day (6 Hours)' }
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    // Select elements
    appState.bookingModal = document.getElementById('booking-modal-overlay');
    appState.bookingsDrawer = document.getElementById('bookings-drawer');
    appState.drawerOverlay = document.getElementById('drawer-overlay');
    
    // Initialize Lucide icons
    lucide.createIcons();
    
    // Load Bookings from localStorage
    loadBookingsFromStorage();
    
    // Event listeners
    window.addEventListener('scroll', handleHeaderScroll);
    document.getElementById('btn-open-drawer').addEventListener('click', openDrawer);
    
    // Setup portfolio category filters
    setupPortfolioFilters();
    
    // Setup modal keyboard closure
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeBookingModal();
            closeDrawer();
            closeLightbox();
        }
    });
});

// Scroll Handler for Navigation Bar
function handleHeaderScroll() {
    const header = document.getElementById('header');
    if (window.scrollY > 50) {
        header.classList.add('scrolled');
    } else {
        header.classList.remove('scrolled');
    }
}

// Portfolio Filter Mechanism
function setupPortfolioFilters() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    const portfolioItems = document.querySelectorAll('.portfolio-item');
    
    filterButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Update active button classes
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const category = btn.getAttribute('data-filter');
            
            // Filter grid items
            portfolioItems.forEach(item => {
                const itemCat = item.getAttribute('data-category');
                if (category === 'all' || itemCat === category) {
                    item.classList.remove('hidden');
                } else {
                    item.classList.add('hidden');
                }
            });
        });
    });
}

// Lightbox modal functionality
function openLightbox(element) {
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxTitle = document.getElementById('lightbox-title');
    const lightboxAuthor = document.getElementById('lightbox-author');
    
    const imgSource = element.querySelector('img').src;
    const cat = element.querySelector('.portfolio-item-cat').textContent;
    const title = element.querySelector('.portfolio-item-title').textContent;
    const author = element.querySelector('.portfolio-item-author').textContent;
    
    lightboxImg.src = imgSource;
    lightboxImg.alt = title;
    lightboxTitle.textContent = title;
    lightboxAuthor.textContent = `${author} (${cat})`;
    
    lightbox.classList.add('active');
}

function closeLightbox() {
    const lightbox = document.getElementById('lightbox');
    lightbox.classList.remove('active');
}

// Local Storage Booking Database Handlers
function loadBookingsFromStorage() {
    const stored = localStorage.getItem('aura_studios_bookings');
    if (stored) {
        try {
            appState.bookings = JSON.parse(stored);
        } catch (e) {
            console.error('Error parsing bookings from storage, resetting storage', e);
            appState.bookings = [];
            localStorage.setItem('aura_studios_bookings', JSON.stringify([]));
        }
    } else {
        appState.bookings = [];
    }
    updateBookingsBadge();
}

function saveBookingsToStorage() {
    localStorage.setItem('aura_studios_bookings', JSON.stringify(appState.bookings));
    updateBookingsBadge();
    renderBookingsInDrawer();
}

function updateBookingsBadge() {
    const badge = document.getElementById('bookings-count-badge');
    const count = appState.bookings.length;
    
    if (count > 0) {
        badge.textContent = count;
        badge.style.display = 'inline-block';
    } else {
        badge.style.display = 'none';
    }
}

// Toast Notifications System
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'toast-error' : ''}`;
    
    const iconName = type === 'error' ? 'alert-triangle' : 'check-circle';
    toast.innerHTML = `
        <i data-lucide="${iconName}" style="width:20px; height:20px;"></i>
        <span>${message}</span>
    `;
    
    container.appendChild(toast);
    lucide.createIcons();
    
    // Fade out and remove toast after 4s
    setTimeout(() => {
        toast.style.animation = 'slideInToast 0.3s reverse forwards';
        setTimeout(() => {
            if (toast.parentNode === container) {
                container.removeChild(toast);
            }
        }, 300);
    }, 3700);
}

// Side Drawer Operations
function openDrawer() {
    appState.bookingsDrawer.classList.add('active');
    appState.drawerOverlay.classList.add('active');
    renderBookingsInDrawer();
}

function closeDrawer() {
    appState.bookingsDrawer.classList.remove('active');
    appState.drawerOverlay.classList.remove('active');
}

function renderBookingsInDrawer() {
    const listContainer = document.getElementById('bookings-drawer-list');
    listContainer.innerHTML = '';
    
    if (appState.bookings.length === 0) {
        listContainer.innerHTML = `
            <div class="empty-bookings-state">
                <div class="empty-bookings-icon"><i data-lucide="calendar-off" style="width:48px; height:48px;"></i></div>
                <h4 style="font-size:1.3rem; margin-bottom:10px;">No Bookings Found</h4>
                <p style="font-size:0.95rem; margin-bottom:24px;">You haven't scheduled any photography sessions with us yet.</p>
                <button class="btn btn-primary" style="padding:12px 24px; font-size:0.85rem;" onclick="closeDrawer(); openBookingModal();">Book a Session</button>
            </div>
        `;
        lucide.createIcons();
        return;
    }
    
    // Sort bookings: future bookings first
    const sorted = [...appState.bookings].sort((a, b) => new Date(a.date) - new Date(b.date));
    
    sorted.forEach(booking => {
        const artistInfo = ARTIST_MAP[booking.artist] || { name: booking.artist, specialty: '' };
        const packageInfo = PACKAGE_MAP[booking.package] || { name: booking.package, price: booking.price };
        
        const card = document.createElement('div');
        card.className = 'booking-item-card';
        card.innerHTML = `
            <div class="booking-item-id">Reference: ${booking.id}</div>
            <h4 class="booking-item-photographer">${artistInfo.name}</h4>
            <div class="booking-item-meta">
                <span><i data-lucide="tag" style="width:14px; height:14px;"></i> ${packageInfo.name} ($${booking.price})</span>
                <span><i data-lucide="calendar" style="width:14px; height:14px;"></i> ${formatDateFriendly(booking.date)}</span>
                <span><i data-lucide="clock" style="width:14px; height:14px;"></i> ${booking.time}</span>
                <span><i data-lucide="user" style="width:14px; height:14px;"></i> Client: ${booking.clientName}</span>
            </div>
            <div class="booking-item-actions">
                <button class="btn-item-action btn-reschedule" onclick="rescheduleBooking('${booking.id}')">Reschedule</button>
                <button class="btn-item-action btn-cancel-booking" onclick="cancelBooking('${booking.id}')">Cancel</button>
            </div>
        `;
        listContainer.appendChild(card);
    });
    
    lucide.createIcons();
}

function cancelBooking(id) {
    if (confirm('Are you sure you want to cancel this photography session?')) {
        appState.bookings = appState.bookings.filter(b => b.id !== id);
        saveBookingsToStorage();
        showToast('Photography session cancelled successfully.', 'success');
    }
}

function rescheduleBooking(id) {
    const booking = appState.bookings.find(b => b.id === id);
    if (!booking) return;
    
    // Close drawer
    closeDrawer();
    
    // Setup booking modal states for Reschedule Flow
    appState.rescheduleBookingId = id;
    appState.selectedArtist = booking.artist;
    appState.selectedPackage = booking.package;
    appState.selectedPackagePrice = booking.price;
    
    // Format existing date to Date object
    appState.selectedDate = new Date(booking.date);
    appState.selectedTime = booking.time;
    
    // Sync calendar views
    appState.currentCalendarYear = appState.selectedDate.getFullYear();
    appState.currentCalendarMonth = appState.selectedDate.getMonth();
    
    // Pre-populate Step 3 Form values so customer doesn't re-type them
    document.getElementById('client-name').value = booking.clientName || '';
    document.getElementById('client-email').value = booking.clientEmail || '';
    document.getElementById('client-phone').value = booking.clientPhone || '';
    document.getElementById('shoot-type').value = booking.shootType || '';
    document.getElementById('client-notes').value = booking.clientNotes || '';
    
    // Open modal directly on Step 2 (Date & Time Picker)
    openBookingModalDirectToStep(2);
}

// Interactive Multi-Step Booking Modal Logic
function openBookingModal(artist = null, packageType = null) {
    // Reset Modal Form Stepper States
    appState.currentStep = 1;
    appState.rescheduleBookingId = null;
    
    // Reset Form Input fields
    document.getElementById('client-name').value = '';
    document.getElementById('client-email').value = '';
    document.getElementById('client-phone').value = '';
    document.getElementById('shoot-type').value = '';
    document.getElementById('client-notes').value = '';
    
    // Pre-selections if provided from CTAs
    appState.selectedArtist = artist;
    appState.selectedPackage = packageType;
    appState.selectedPackagePrice = packageType ? PACKAGE_MAP[packageType].price : 0;
    
    appState.selectedDate = null;
    appState.selectedTime = null;
    
    // Setup UI components and sync step classes
    document.getElementById('booking-modal-title').textContent = 'Book a Session';
    showWizardStep(1);
    
    // Open overlay
    appState.bookingModal.classList.add('active');
}

function openBookingModalDirectToStep(stepNumber) {
    appState.currentStep = stepNumber;
    
    if (appState.rescheduleBookingId) {
        document.getElementById('booking-modal-title').textContent = 'Reschedule Session';
    } else {
        document.getElementById('booking-modal-title').textContent = 'Book a Session';
    }
    
    showWizardStep(stepNumber);
    appState.bookingModal.classList.add('active');
}

function closeBookingModal() {
    appState.bookingModal.classList.remove('active');
    // Clear variables
    appState.rescheduleBookingId = null;
}

// Show/Hide steps and update controls
function showWizardStep(stepNum) {
    // Hide all steps
    document.querySelectorAll('.booking-wizard-step').forEach(step => {
        step.classList.remove('active');
    });
    
    // Show active step
    const targetStep = document.querySelector(`.booking-wizard-step[data-step="${stepNum}"]`);
    if (targetStep) targetStep.classList.add('active');
    
    // Sync indicator dots
    document.querySelectorAll('.wizard-dot').forEach(dot => {
        dot.classList.remove('active');
        if (parseInt(dot.getAttribute('data-dot')) <= stepNum) {
            dot.classList.add('active');
        }
    });
    
    // Sync footer wizard action buttons
    const btnPrev = document.getElementById('btn-wizard-prev');
    const btnNext = document.getElementById('btn-wizard-next');
    const footer = document.getElementById('booking-modal-footer');
    
    if (stepNum === 4) {
        footer.style.display = 'none'; // Success screen has its own closure button
    } else {
        footer.style.display = 'flex';
        btnPrev.disabled = stepNum === 1;
        
        // Show "Submit Booking" on step 3, otherwise "Continue"
        if (stepNum === 3) {
            btnNext.textContent = appState.rescheduleBookingId ? 'Confirm Reschedule' : 'Complete Booking';
        } else {
            btnNext.textContent = 'Continue';
        }
    }
    
    // Init step specific UI elements
    if (stepNum === 1) {
        renderStep1Selections();
    } else if (stepNum === 2) {
        renderCalendar();
        renderTimeSlots();
        updateSummary();
    }
}

// Step 1: Handle selection indicators
function renderStep1Selections() {
    // Artist selections
    document.querySelectorAll('#photographer-selection-grid .selection-card').forEach(card => {
        card.classList.remove('selected');
        if (card.getAttribute('data-artist') === appState.selectedArtist) {
            card.classList.add('selected');
        }
    });
    
    // Package selections
    document.querySelectorAll('#package-selection-grid .selection-card').forEach(card => {
        card.classList.remove('selected');
        if (card.getAttribute('data-package') === appState.selectedPackage) {
            card.classList.add('selected');
        }
    });
}

function selectArtist(artistCode) {
    appState.selectedArtist = artistCode;
    renderStep1Selections();
}

function selectPackage(packageCode, price) {
    appState.selectedPackage = packageCode;
    appState.selectedPackagePrice = price;
    renderStep1Selections();
}

// Stepper Navigation Validation
function nextWizardStep() {
    if (appState.currentStep === 1) {
        // Validation: Artist & Package must be chosen
        if (!appState.selectedArtist) {
            showToast('Please select a photographer to continue.', 'error');
            return;
        }
        if (!appState.selectedPackage) {
            showToast('Please choose a session package to continue.', 'error');
            return;
        }
        
        appState.currentStep = 2;
        showWizardStep(2);
    } 
    else if (appState.currentStep === 2) {
        // Validation: Date & Time slot must be chosen
        if (!appState.selectedDate) {
            showToast('Please select a shoot date on the calendar.', 'error');
            return;
        }
        if (!appState.selectedTime) {
            showToast('Please select an available time slot.', 'error');
            return;
        }
        
        appState.currentStep = 3;
        showWizardStep(3);
    } 
    else if (appState.currentStep === 3) {
        // Validation: Form details
        const name = document.getElementById('client-name').value.trim();
        const email = document.getElementById('client-email').value.trim();
        const phone = document.getElementById('client-phone').value.trim();
        const shootType = document.getElementById('shoot-type').value.trim();
        const notes = document.getElementById('client-notes').value.trim();
        
        if (!name || !email || !phone) {
            showToast('Please fill out all required form fields (*).', 'error');
            return;
        }
        
        // Execute booking persistence
        if (appState.rescheduleBookingId) {
            // Find existing booking and edit
            const idx = appState.bookings.findIndex(b => b.id === appState.rescheduleBookingId);
            if (idx !== -1) {
                appState.bookings[idx].date = appState.selectedDate.toISOString().split('T')[0];
                appState.bookings[idx].time = appState.selectedTime;
                // Update client details too
                appState.bookings[idx].clientName = name;
                appState.bookings[idx].clientEmail = email;
                appState.bookings[idx].clientPhone = phone;
                appState.bookings[idx].shootType = shootType;
                appState.bookings[idx].clientNotes = notes;
                
                const bookingRef = appState.bookings[idx].id;
                saveBookingsToStorage();
                
                showToast(`Session rescheduled successfully. Ref: ${bookingRef}`, 'success');
                showSuccessScreen(appState.bookings[idx]);
            }
        } else {
            // Create new booking
            const newRef = 'AU-' + Math.floor(100000 + Math.random() * 900000);
            const newBooking = {
                id: newRef,
                artist: appState.selectedArtist,
                package: appState.selectedPackage,
                price: appState.selectedPackagePrice,
                date: appState.selectedDate.toISOString().split('T')[0],
                time: appState.selectedTime,
                clientName: name,
                clientEmail: email,
                clientPhone: phone,
                shootType: shootType,
                clientNotes: notes
            };
            
            appState.bookings.push(newBooking);
            saveBookingsToStorage();
            
            showToast(`Session booked successfully. Ref: ${newRef}`, 'success');
            showSuccessScreen(newBooking);
        }
        
        appState.currentStep = 4;
        showWizardStep(4);
    }
}

function prevWizardStep() {
    if (appState.currentStep > 1) {
        // If rescheduling, clicking back on step 2 takes you nowhere since you can't re-select package
        if (appState.rescheduleBookingId && appState.currentStep === 2) {
            closeBookingModal();
            openDrawer();
            return;
        }
        appState.currentStep--;
        showWizardStep(appState.currentStep);
    }
}

// Populate and show final confirmation step
function showSuccessScreen(booking) {
    const artistInfo = ARTIST_MAP[booking.artist] || { name: booking.artist };
    const packageInfo = PACKAGE_MAP[booking.package] || { name: booking.package };
    
    document.getElementById('success-ref').textContent = booking.id;
    document.getElementById('success-artist').textContent = artistInfo.name;
    document.getElementById('success-package').textContent = packageInfo.name;
    document.getElementById('success-date').textContent = formatDateFriendly(booking.date);
    document.getElementById('success-time').textContent = booking.time;
    document.getElementById('success-price').textContent = `$${booking.price}`;
}

// Step 2: Custom Calendar Engine
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function renderCalendar() {
    const daysGrid = document.getElementById('calendar-days-grid');
    const monthYearTitle = document.getElementById('calendar-month-year');
    
    daysGrid.innerHTML = '';
    
    // Set Header Title
    monthYearTitle.textContent = `${MONTHS[appState.currentCalendarMonth]} ${appState.currentCalendarYear}`;
    
    // Render Day Labels
    DAYS.forEach(day => {
        const label = document.createElement('div');
        label.className = 'calendar-day-label';
        label.textContent = day;
        daysGrid.appendChild(label);
    });
    
    // Get first day of the month and number of days in the month
    const firstDayIndex = new Date(appState.currentCalendarYear, appState.currentCalendarMonth, 1).getDay();
    const totalDays = new Date(appState.currentCalendarYear, appState.currentCalendarMonth + 1, 0).getDate();
    
    // Render empty spaces for previous month's tail days
    for (let i = 0; i < firstDayIndex; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.className = 'calendar-day empty';
        daysGrid.appendChild(emptyCell);
    }
    
    // Current date helpers for disabling past days
    const today = new Date();
    today.setHours(0,0,0,0);
    
    // Render days of the month
    for (let dayNum = 1; dayNum <= totalDays; dayNum++) {
        const dayCell = document.createElement('div');
        dayCell.className = 'calendar-day';
        dayCell.textContent = dayNum;
        
        const cellDate = new Date(appState.currentCalendarYear, appState.currentCalendarMonth, dayNum);
        cellDate.setHours(0,0,0,0);
        
        // Highlight Today
        if (cellDate.getTime() === today.getTime()) {
            dayCell.classList.add('today');
        }
        
        // Disable past dates
        if (cellDate < today) {
            dayCell.classList.add('past');
        } else {
            // Click Handler for picking date
            dayCell.addEventListener('click', () => {
                appState.selectedDate = new Date(appState.currentCalendarYear, appState.currentCalendarMonth, dayNum);
                // When date changes, we reset the selected slot to avoid confusion
                appState.selectedTime = null;
                renderCalendar(); // Re-render to show active styling
                renderTimeSlots(); // Re-evaluate slot availability based on new date selection
                updateSummary();
            });
            
            // Highlight Selected Date
            if (appState.selectedDate && cellDate.getTime() === appState.selectedDate.getTime()) {
                dayCell.classList.add('selected');
            }
        }
        
        daysGrid.appendChild(dayCell);
    }
    
    lucide.createIcons();
}

function prevMonth() {
    const today = new Date();
    // Cannot navigate to past months
    if (appState.currentCalendarYear === today.getFullYear() && appState.currentCalendarMonth <= today.getMonth()) {
        showToast('Cannot navigate to historical dates.', 'error');
        return;
    }
    
    appState.currentCalendarMonth--;
    if (appState.currentCalendarMonth < 0) {
        appState.currentCalendarMonth = 11;
        appState.currentCalendarYear--;
    }
    renderCalendar();
}

function nextMonth() {
    appState.currentCalendarMonth++;
    if (appState.currentCalendarMonth > 11) {
        appState.currentCalendarMonth = 0;
        appState.currentCalendarYear++;
    }
    renderCalendar();
}

// Time Slots Selection & Collision Checker
function renderTimeSlots() {
    const slots = document.querySelectorAll('#timeslots-grid .timeslot-btn');
    
    slots.forEach(slot => {
        const timeVal = slot.getAttribute('data-time');
        
        // Clear classes
        slot.classList.remove('selected', 'disabled');
        
        // If date is not selected yet, slots are disabled
        if (!appState.selectedDate) {
            slot.classList.add('disabled');
            return;
        }
        
        // Check local storage bookings collision:
        // Double-booking logic: if the selected photographer is already booked on this exact date and time, disable this slot!
        const formattedTargetDate = appState.selectedDate.toISOString().split('T')[0];
        
        const hasCollision = appState.bookings.some(booking => {
            // Exclude checking the current booking itself if rescheduling
            if (appState.rescheduleBookingId && booking.id === appState.rescheduleBookingId) {
                return false;
            }
            
            return booking.artist === appState.selectedArtist && 
                   booking.date === formattedTargetDate && 
                   booking.time === timeVal;
        });
        
        if (hasCollision) {
            slot.classList.add('disabled');
            // If the user previously had this selected, clear selection
            if (appState.selectedTime === timeVal) {
                appState.selectedTime = null;
            }
        } else {
            // Highlight selected slot
            if (appState.selectedTime === timeVal) {
                slot.classList.add('selected');
            }
        }
    });
}

function selectTimeSlot(timeVal) {
    if (!appState.selectedDate) {
        showToast('Please select a date on the calendar first.', 'error');
        return;
    }
    
    appState.selectedTime = timeVal;
    renderTimeSlots();
    updateSummary();
}

// Step 2 Summary Block Updates
function updateSummary() {
    const artistVal = document.getElementById('summary-artist');
    const packageVal = document.getElementById('summary-package');
    const dateVal = document.getElementById('summary-date');
    const timeVal = document.getElementById('summary-time');
    const priceVal = document.getElementById('summary-price');
    
    const artistObj = ARTIST_MAP[appState.selectedArtist] || { name: '-' };
    const packageObj = PACKAGE_MAP[appState.selectedPackage] || { name: '-', price: 0 };
    
    artistVal.textContent = artistObj.name;
    packageVal.textContent = packageObj.name;
    priceVal.textContent = `$${packageObj.price}`;
    
    if (appState.selectedDate) {
        dateVal.textContent = formatDateFriendly(appState.selectedDate.toISOString().split('T')[0]);
    } else {
        dateVal.textContent = '-';
    }
    
    timeVal.textContent = appState.selectedTime || '-';
}

// Formatting Helper Functions
function formatDateFriendly(dateString) {
    if (!dateString) return '-';
    const parts = dateString.split('-');
    if (parts.length !== 3) return dateString;
    
    // Create UTC date representation to avoid timezone offsets
    const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    
    const options = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' };
    return date.toLocaleDateString('en-US', options);
}
