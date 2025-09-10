// Google Sheets Configuration
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwWcLz72esPJESYPsMbNirO10NYiZ3SQo4gf6AYgZkL5hj9zog7wDtULLtBOCEmLC1l8Q/exec';

// DOM Elements
const form = document.getElementById('surveyForm');
const submitBtn = document.getElementById('submitBtn');
const btnText = submitBtn.querySelector('.btn-text');
const spinner = submitBtn.querySelector('.spinner');
const progressFill = document.getElementById('progressFill');
const overlay = document.getElementById('overlay');
const successMessage = document.getElementById('successMessage');

// Progress Bar Update
function updateProgressBar() {
    const totalFields = form.querySelectorAll('input[required], select[required], textarea[required]').length;
    const filledFields = form.querySelectorAll('input[required]:valid, select[required]:valid, textarea[required]:valid').length;
    const progress = (filledFields / totalFields) * 100;
    progressFill.style.width = progress + '%';
}

// Add event listeners for progress bar
form.addEventListener('input', updateProgressBar);
form.addEventListener('change', updateProgressBar);

// Show/Hide other factors input
document.getElementById('factor6').addEventListener('change', function() {
    const otherFactorsInput = document.getElementById('otherFactors');
    if (this.checked) {
        otherFactorsInput.style.display = 'block';
        otherFactorsInput.required = true;
    } else {
        otherFactorsInput.style.display = 'none';
        otherFactorsInput.required = false;
        otherFactorsInput.value = '';
    }
});

// Form Validation
function validateForm() {
    // Check if at least one checkbox is selected for purchase factors
    const checkboxes = document.querySelectorAll('input[name="purchaseFactors"]');
    const isChecked = Array.from(checkboxes).some(checkbox => checkbox.checked);
    
    if (!isChecked) {
        alert('يرجى اختيار عامل واحد على الأقل يؤثر على قرارك عند الشراء');
        return false;
    }
    
    // Validate phone numbers
    const phoneInputs = ['registeredPhone', 'contactPhone'];
    for (let phoneId of phoneInputs) {
        const phoneValue = document.getElementById(phoneId).value;
        // Remove spaces only for validation
        const phone = phoneValue.replace(/\s/g, '');
        if (phone.length < 10) {
            alert('يرجى إدخال رقم هاتف صحيح (10 أرقام على الأقل)');
            document.getElementById(phoneId).focus();
            return false;
        }
    }
    
    // Validate governorate selection
    const governorate = document.getElementById('governorate').value;
    if (!governorate) {
        alert('يرجى اختيار المحافظة');
        document.getElementById('governorate').focus();
        return false;
    }
    
    return true;
}

// Collect Form Data
function collectFormData() {
    const formData = new FormData(form);
    const data = {};
    
    // Collect text inputs and radio buttons
    for (let [key, value] of formData.entries()) {
        if (!data[key]) {
            data[key] = value;
        }
    }
    
    // Specifically collect governorate
    data.governorate = document.getElementById('governorate').value;
    
    // Collect checkboxes (purchase factors)
    const purchaseFactors = [];
    document.querySelectorAll('input[name="purchaseFactors"]:checked').forEach(checkbox => {
        purchaseFactors.push(checkbox.value);
    });
    data.purchaseFactors = purchaseFactors.join(', ');
    
    // Keep phone numbers as entered (with formatting)
    data.registeredPhone = document.getElementById('registeredPhone').value;
    data.contactPhone = document.getElementById('contactPhone').value;
    
    // Add timestamp
    data.timestamp = new Date().toLocaleString('ar-EG', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    
    return data;
}

// Submit to Google Sheets
async function submitToGoogleSheets(data) {
    try {
        const response = await fetch(GOOGLE_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            cache: 'no-cache',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        return true;
    } catch (error) {
        console.error('Error submitting to Google Sheets:', error);
        return false;
    }
}

// Show Success Message
function showSuccessMessage() {
    overlay.style.display = 'block';
    successMessage.style.display = 'block';
    document.body.style.overflow = 'hidden';
    
    // Add confetti effect
    createConfetti();
}

// Create Confetti Effect
function createConfetti() {
    const colors = ['#2563eb', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6'];
    const confettiCount = 50;
    
    for (let i = 0; i < confettiCount; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti';
        confetti.style.cssText = `
            position: fixed;
            width: 10px;
            height: 10px;
            background: ${colors[Math.floor(Math.random() * colors.length)]};
            left: ${Math.random() * 100}%;
            animation: fall ${Math.random() * 3 + 2}s linear forwards;
            z-index: 10000;
        `;
        document.body.appendChild(confetti);
        
        // Remove confetti after animation
        setTimeout(() => confetti.remove(), 5000);
    }
}

// Close Success Message
function closeSuccessMessage() {
    overlay.style.display = 'none';
    successMessage.style.display = 'none';
    document.body.style.overflow = 'auto';
    
    // Reset form
    form.reset();
    updateProgressBar();
    
    // Remove any remaining confetti
    document.querySelectorAll('.confetti').forEach(c => c.remove());
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Make closeSuccessMessage global
window.closeSuccessMessage = closeSuccessMessage;

// Form Submit Handler
form.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    // Validate form
    if (!validateForm()) {
        return;
    }
    
    // Show loading state
    submitBtn.disabled = true;
    submitBtn.classList.add('loading');
    btnText.textContent = 'جاري الإرسال...';
    
    // Collect form data
    const data = collectFormData();
    
    // Log data for debugging
    console.log('Submitting data:', data);
    
    // Submit to Google Sheets
    const success = await submitToGoogleSheets(data);
    
    // Hide loading state
    submitBtn.disabled = false;
    submitBtn.classList.remove('loading');
    btnText.textContent = 'إرسال الاستبيان';
    
    if (success) {
        showSuccessMessage();
    } else {
        alert('حدث خطأ أثناء الإرسال. يرجى المحاولة مرة أخرى.');
    }
});

// Add smooth scrolling for better UX
document.querySelectorAll('.section').forEach(section => {
    section.addEventListener('click', function(e) {
        // Don't scroll if clicking on form elements
        if (e.target.tagName !== 'DIV') return;
        this.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
});

// Auto-format phone numbers (keeps zeros)
document.querySelectorAll('input[type="tel"]').forEach(input => {
    input.addEventListener('input', function(e) {
        let value = e.target.value;
        
        // Only allow numbers and spaces
        value = value.replace(/[^\d\s]/g, '');
        
        // Format the phone number if it's all digits
        const digitsOnly = value.replace(/\s/g, '');
        if (digitsOnly.length > 0) {
            let formatted = '';
            
            // Format as: 010 1234 5678
            if (digitsOnly.length <= 3) {
                formatted = digitsOnly;
            } else if (digitsOnly.length <= 7) {
                formatted = digitsOnly.slice(0, 3) + ' ' + digitsOnly.slice(3);
            } else {
                formatted = digitsOnly.slice(0, 3) + ' ' + digitsOnly.slice(3, 7) + ' ' + digitsOnly.slice(7, 11);
            }
            
            e.target.value = formatted;
        } else {
            e.target.value = '';
        }
    });
    
    // Validate on blur
    input.addEventListener('blur', function() {
        const digitsOnly = this.value.replace(/\s/g, '');
        if (digitsOnly.length > 0 && digitsOnly.length < 10) {
            this.style.borderColor = '#ef4444';
        } else {
            this.style.borderColor = '';
        }
    });
});

// Animate sections on scroll
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -100px 0px'
};

const observer = new IntersectionObserver(function(entries) {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
            entry.target.classList.add('visible');
        }
    });
}, observerOptions);

document.querySelectorAll('.section').forEach(section => {
    section.style.opacity = '0';
    section.style.transform = 'translateY(20px)';
    section.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(section);
});

// Add floating animation to logo
// const logo = document.querySelector('.logo');
// if (logo) {
//     logo.addEventListener('mouseenter', function() {
//         this.style.animation = 'none';
//         setTimeout(() => {
//             this.style.animation = 'float 3s ease-in-out infinite';
//         }, 10);
//     });
// }

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    updateProgressBar();
    
    // Add CSS for confetti animation
    const style = document.createElement('style');
    style.textContent = `
        @keyframes fall {
            to {
                transform: translateY(100vh) rotate(360deg);
            }
        }
        
        .confetti {
            border-radius: 50%;
        }
    `;
    document.head.appendChild(style);
});

// Handle governorate selection animation
document.getElementById('governorate').addEventListener('change', function() {
    if (this.value) {
        this.style.borderColor = '#10b981';
        setTimeout(() => {
            this.style.borderColor = '';
        }, 1000);
    }
});