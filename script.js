document.addEventListener('DOMContentLoaded', () => {
    // === 1. ACTIVE NAVIGATION UNDERLINE MICRO-INTERACTION ===
    const currentPath = window.location.pathname.split("/").pop() || "index.html";
    const navLinks = document.querySelectorAll('.nav-links a');
    
    navLinks.forEach(link => {
        if (link.getAttribute('href') === currentPath) {
            link.classList.add('active');
        }
    });

    // === 2. DYNAMIC ROOM FILTERING SYSTEM (rooms.html) ===
    const roomFilters = document.querySelectorAll('.sidebar input[type="checkbox"]');
    const roomArticles = document.querySelectorAll('.rooms-list .room-row-card');
    const clearFiltersBtn = document.getElementById('clearFilters');

    if (roomFilters.length > 0 && roomArticles.length > 0) {
        roomFilters.forEach(checkbox => {
            checkbox.addEventListener('change', filterRooms);
        });
    }

    function filterRooms() {
        const checkedFilters = {
            beds: Array.from(document.querySelectorAll('input[name="beds"]:checked')).map(el => el.value),
            view: Array.from(document.querySelectorAll('input[name="view"]:checked')).map(el => el.value),
            type: Array.from(document.querySelectorAll('input[name="type"]:checked')).map(el => el.value)
        };

        const hasActiveFilters = Object.values(checkedFilters).some(arr => arr.length > 0);
        let visibleCount = 0;

        roomArticles.forEach(article => {
            if (!hasActiveFilters) {
                article.style.display = 'flex';
                visibleCount++;
                return;
            }

            const roomBeds = article.getAttribute('data-beds');
            const roomView = article.getAttribute('data-view');
            const roomType = article.getAttribute('data-type');

            const matchesBeds = checkedFilters.beds.length === 0 || checkedFilters.beds.includes(roomBeds);
            const matchesView = checkedFilters.view.length === 0 || checkedFilters.view.includes(roomView);
            const matchesType = checkedFilters.type.length === 0 || checkedFilters.type.includes(roomType);

            if (matchesBeds && matchesView && matchesType) {
                article.style.display = 'flex';
                visibleCount++;
            } else {
                article.style.display = 'none';
            }
        });

        // Show/hide no results message
        let noResultsMsg = document.querySelector('.no-results');
        if (visibleCount === 0 && roomArticles.length > 0) {
            if (!noResultsMsg) {
                noResultsMsg = document.createElement('div');
                noResultsMsg.className = 'no-results';
                noResultsMsg.innerHTML = '<p>😔 No rooms match your filters. Please try different options.</p>';
                document.querySelector('.rooms-list').appendChild(noResultsMsg);
            }
            noResultsMsg.style.display = 'block';
        } else if (noResultsMsg) {
            noResultsMsg.style.display = 'none';
        }
    }

    if (clearFiltersBtn) {
        clearFiltersBtn.addEventListener('click', () => {
            roomFilters.forEach(checkbox => {
                checkbox.checked = false;
            });
            filterRooms();
        });
    }

    // === 3. SMART DATE VALIDATION & RESERVATION LOGIC (book-now.html) ===
    const bookingForm = document.getElementById('bookingForm');
    const checkInInput = document.getElementById('check-in');
    const checkOutInput = document.getElementById('check-out');

    if (checkInInput && checkOutInput) {
        const today = new Date().toISOString().split('T')[0];
        checkInInput.min = today;

        checkInInput.addEventListener('change', () => {
            if (checkInInput.value) {
                let nextDay = new Date(checkInInput.value);
                nextDay.setDate(nextDay.getDate() + 1);
                checkOutInput.min = nextDay.toISOString().split('T')[0];
                
                if (checkOutInput.value && checkOutInput.value <= checkInInput.value) {
                    checkOutInput.value = checkOutInput.min;
                }
            }
        });
    }

    // Save booking to localStorage
    function saveBookingToLocalStorage(bookingData) {
        let bookings = JSON.parse(localStorage.getItem('grandHorizonBookings') || '[]');
        bookings.push({
            ...bookingData,
            id: Date.now(),
            timestamp: new Date().toISOString()
        });
        localStorage.setItem('grandHorizonBookings', JSON.stringify(bookings));
    }

    // Show modal function
    function showModal(message, isError = false) {
        const modalHtml = `
            <div id="booking-modal" class="modal-overlay">
                <div class="modal-content">
                    <div class="modal-icon">${isError ? '⚠️' : '✓'}</div>
                    <h3>${isError ? 'Something Went Wrong' : 'Reservation Requested!'}</h3>
                    <p>${message}</p>
                    <button class="modal-close" id="close-modal">${isError ? 'Try Again' : 'Wonderful'}</button>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        
        const modal = document.getElementById('booking-modal');
        setTimeout(() => modal.classList.add('show'), 10);

        const closeBtn = document.getElementById('close-modal');
        closeBtn.addEventListener('click', () => {
            modal.classList.remove('show');
            setTimeout(() => {
                modal.remove();
            }, 300);
        });
    }

    if (bookingForm) {
        bookingForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            // Get form values
            const guestName = document.getElementById('name').value.trim();
            const guestEmail = document.getElementById('email').value.trim();
            const guestPhone = document.getElementById('phone')?.value.trim() || '';
            const checkIn = document.getElementById('check-in')?.value;
            const checkOut = document.getElementById('check-out')?.value;
            const guests = document.getElementById('guests')?.value;
            const roomSelect = document.getElementById('room-type');
            const roomSelected = roomSelect?.options[roomSelect.selectedIndex]?.text || 'Not specified';
            const message = document.getElementById('message')?.value || '';

            // Basic validation
            if (!guestName || !guestEmail || !checkIn || !checkOut || !guests) {
                showModal('Please fill in all required fields (*).', true);
                return;
            }

            // Email validation
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(guestEmail)) {
                showModal('Please enter a valid email address.', true);
                return;
            }

            // Date validation
            const checkInDate = new Date(checkIn);
            const checkOutDate = new Date(checkOut);
            const todayDate = new Date();
            todayDate.setHours(0, 0, 0, 0);

            if (checkInDate < todayDate) {
                showModal('Check-in date cannot be in the past.', true);
                return;
            }

            if (checkOutDate <= checkInDate) {
                showModal('Check-out date must be after check-in date.', true);
                return;
            }

            // Calculate nights
            const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));
            
            // Save to localStorage
            const bookingData = {
                name: guestName,
                email: guestEmail,
                phone: guestPhone,
                checkIn: checkIn,
                checkOut: checkOut,
                nights: nights,
                guests: guests,
                room: roomSelected,
                message: message
            };
            
            saveBookingToLocalStorage(bookingData);
            
            // Show success modal
            const successMessage = `Thank you, <strong>${guestName}</strong>. Your luxury stay request for the <strong>${roomSelected}</strong> (${nights} night${nights !== 1 ? 's' : ''}) has been transmitted. Our elite concierge team will contact you at <strong>${guestEmail}</strong> within 2 hours to finalize booking.`;
            
            showModal(successMessage, false);
            
            // Reset form
            bookingForm.reset();
        });
    }

    // === 4. LAZY LOADING FOR IMAGES ===
    const images = document.querySelectorAll('img');
    const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                if (img.dataset.src) {
                    img.src = img.dataset.src;
                    img.removeAttribute('data-src');
                }
                observer.unobserve(img);
            }
        });
    });

    images.forEach(img => {
        if (img.src && !img.complete) {
            img.loading = 'lazy';
        }
        imageObserver.observe(img);
    });

    // === 5. SMOOTH SCROLL FOR ANCHOR LINKS ===
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });

    // === 6. PHONE NUMBER FORMATTING (Optional enhancement) ===
    const phoneInput = document.getElementById('phone');
    if (phoneInput) {
        phoneInput.addEventListener('input', function(e) {
            let value = this.value.replace(/\D/g, '');
            if (value.length > 0) {
                if (value.length <= 3) {
                    this.value = value;
                } else if (value.length <= 6) {
                    this.value = `(${value.slice(0,3)}) ${value.slice(3)}`;
                } else {
                    this.value = `(${value.slice(0,3)}) ${value.slice(3,6)}-${value.slice(6,10)}`;
                }
            }
        });
    }

    console.log('Grand Horizon Resort - Website fully loaded and optimized!');
});