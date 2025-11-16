// ==================== State Management ====================
let otpValues = ['', '', '', '', '', ''];
let loading = false;
let userEmail = '';

const API_URL = 'https://payment-form-server-8a64.vercel.app/api/payment';

// ==================== Get DOM Elements ====================
const otpInputs = document.querySelectorAll('.otp-input');
const verifyBtn = document.getElementById('verifyBtn');
const btnText = document.getElementById('btnText');
const btnLoader = document.getElementById('btnLoader');
const resendBtn = document.getElementById('resendBtn');
const messageBox = document.getElementById('messageBox');
const errorBox = document.getElementById('errorBox');
const userEmailEl = document.getElementById('userEmail');

function init() {
    // Get user email from URL parameters or sessionStorage
    const urlParams = new URLSearchParams(window.location.search);
    userEmail = urlParams.get('email') || sessionStorage.getItem('userEmail') || 'your email';
    
    // Display email
    userEmailEl.textContent = userEmail;
    
    if (userEmail !== 'your email') {
        sessionStorage.setItem('userEmail', userEmail);
    }
    
    // Focus first input
    otpInputs[0].focus();
}

// Call init on page load
init();


otpInputs.forEach((input, index) => {
    
    // Handle input event
    input.addEventListener('input', (e) => {
        const value = e.target.value;
        
        // Only allow single digit numbers
        if (value && !/^\d$/.test(value)) {
            e.target.value = '';
            return;
        }
        
        // Store value
        otpValues[index] = value;
        
        // Auto-focus next input if value entered
        if (value && index < 5) {
            otpInputs[index + 1].focus();
        }
        
        // Update verify button state
        updateVerifyButtonState();
    });
    
    // Handle keydown for navigation
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace') {
            if (!input.value && index > 0) {
                otpInputs[index - 1].focus();
            } else if (input.value) {
                // Clear current value
                setTimeout(() => {
                    otpValues[index] = '';
                    updateVerifyButtonState();
                }, 0);
            }
        }
        // Arrow Left: Move to previous input
        else if (e.key === 'ArrowLeft' && index > 0) {
            e.preventDefault();
            otpInputs[index - 1].focus();
            otpInputs[index - 1].select();
        }
        // Arrow Right: Move to next input
        else if (e.key === 'ArrowRight' && index < 5) {
            e.preventDefault();
            otpInputs[index + 1].focus();
            otpInputs[index + 1].select();
        }
        // Enter: Submit OTP
        else if (e.key === 'Enter') {
            e.preventDefault();
            handleVerifyOTP();
        }
        // Delete: Clear current input
        else if (e.key === 'Delete') {
            e.preventDefault();
            input.value = '';
            otpValues[index] = '';
            updateVerifyButtonState();
        }
    });
    
    // Handle paste event
    input.addEventListener('paste', (e) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData('text').trim().replace(/\s/g, '').slice(0, 6);
        
        // Validate pasted data (only numbers)
        if (!/^\d+$/.test(pastedData)) {
            showError('Please paste only numbers');
            return;
        }
        
        // Fill inputs with pasted data
        pastedData.split('').forEach((char, i) => {
            if (i < 6) {
                otpInputs[i].value = char;
                otpValues[i] = char;
            }
        });
        
        // Focus appropriate input
        const lastIndex = Math.min(pastedData.length - 1, 5);
        if (pastedData.length < 6) {
            otpInputs[pastedData.length].focus();
        } else {
            otpInputs[lastIndex].focus();
        }
        
        // Update verify button state
        updateVerifyButtonState();
    });
    
    // Handle focus event
    input.addEventListener('focus', (e) => {
        // Select text on focus for easy replacement
        e.target.select();
    });
    
    // Handle click event
    input.addEventListener('click', (e) => {
        e.target.select();
    });
});

function updateVerifyButtonState() {
    const otpComplete = otpValues.every(val => val !== '');
    verifyBtn.disabled = !otpComplete || loading;
}

async function handleVerifyOTP() {
    hideMessage();
    hideError();
    
    const otpValue = otpValues.join('');
    
    // Validation
    if (otpValue.length !== 6) {
        showError('Please enter all 6 digits');
        return;
    }
    
    if (!/^\d{6}$/.test(otpValue)) {
        showError('OTP must contain only numbers');
        return;
    }
    
    // Set loading state
    setLoading(true);
    
    try {
        const response = await fetch(`${API_URL}/verify-otp`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email: userEmail,
                otp: otpValue
            })
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            showMessage('OTP verified successfully!');
            
            // Store success state
            sessionStorage.setItem('otpVerified', 'true');
            
            // Redirect to success page after a short delay
            setTimeout(() => {
                window.location.href = 'success.html?email=' + encodeURIComponent(userEmail);
            }, 1500);
        } else {
            showError(data.message || 'Invalid OTP. Please try again.');
            clearOTPInputs();
        }
    } catch (err) {
        showError('Network error. Please check your connection and try again.');
        console.error('Verify OTP Error:', err);
        clearOTPInputs();
    } finally {
        setLoading(false);
    }
}

async function handleResendOTP() {
    hideMessage();
    hideError();
    
    // Disable resend button temporarily
    resendBtn.disabled = true;
    resendBtn.textContent = 'Sending...';
    
    // Clear OTP inputs
    clearOTPInputs();
    
    try {
        const response = await fetch(`${API_URL}/resend-otp`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email: userEmail
            })
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            showMessage('New OTP sent to your email successfully!');
            
            // Re-enable resend button after 30 seconds
            setTimeout(() => {
                resendBtn.disabled = false;
                resendBtn.textContent = "Didn't receive code? Resend OTP";
            }, 30000);
        } else {
            showError(data.message || 'Failed to resend OTP. Please try again.');
            resendBtn.disabled = false;
            resendBtn.textContent = "Didn't receive code? Resend OTP";
        }
    } catch (err) {
        showError('Network error. Please check your connection and try again.');
        console.error('Resend OTP Error:', err);
        resendBtn.disabled = false;
        resendBtn.textContent = "Didn't receive code? Resend OTP";
    }
}

// ==================== Helper Functions ====================

// Set loading state
function setLoading(isLoading) {
    loading = isLoading;
    
    if (isLoading) {
        btnText.textContent = 'Verifying...';
        btnLoader.classList.remove('hidden');
        verifyBtn.disabled = true;
        resendBtn.disabled = true;
        
        // Disable all OTP inputs
        otpInputs.forEach(input => {
            input.disabled = true;
        });
    } else {
        btnText.textContent = 'Verify OTP';
        btnLoader.classList.add('hidden');
        resendBtn.disabled = false;
        
        // Enable all OTP inputs
        otpInputs.forEach(input => {
            input.disabled = false;
        });
        
        updateVerifyButtonState();
    }
}

// Clear all OTP inputs
function clearOTPInputs() {
    otpValues = ['', '', '', '', '', ''];
    otpInputs.forEach(input => {
        input.value = '';
    });
    otpInputs[0].focus();
    updateVerifyButtonState();
}

// Show success message
function showMessage(msg) {
    messageBox.textContent = msg;
    messageBox.classList.remove('hidden');
    // Auto-hide after 5 seconds
    setTimeout(() => {
        hideMessage();
    }, 5000);
}

// Hide success message
function hideMessage() {
    messageBox.classList.add('hidden');
}

// Show error message
function showError(msg) {
    errorBox.textContent = msg;
    errorBox.classList.remove('hidden');
    // Auto-hide after 5 seconds
    setTimeout(() => {
        hideError();
    }, 5000);
}

function hideError() {
    errorBox.classList.add('hidden');
}

verifyBtn.addEventListener('click', handleVerifyOTP);
resendBtn.addEventListener('click', handleResendOTP);

window.addEventListener('load', () => {
    otpInputs[0].focus();
});

document.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && e.target.classList.contains('otp-input')) {
        e.preventDefault();
        handleVerifyOTP();
    }
});