// Food Bot Application
class FoodBot {
    constructor() {
        this.stateData = {};
        this.currentStep = "state";
        this.selectedState = "";
        this.selectedFood = "";
        this.selectedPayment = "";
        this.orderDetails = {};
        this.foodImages = {};
        
        this.initialize();
    }
    
    async initialize() {
        this.chatBox = document.getElementById("chat-box");
        this.userInput = document.getElementById("user-input");
        this.sendBtn = document.getElementById("send-btn");
        this.voiceBtn = document.getElementById("voice-btn");
        this.restartBtn = document.getElementById("restart-btn");
        this.typingIndicator = document.getElementById("typing-indicator");
        this.orderHistory = document.getElementById("order-history");
        this.totalFoods = document.getElementById("total-foods");
        this.totalStates = document.getElementById("total-states");
        
        this.setupEventListeners();
        await this.loadData();
        this.loadOrderHistory();
        this.updateProgressBar();
    }
    
    setupEventListeners() {
        this.sendBtn.addEventListener('click', () => this.sendMessage());
        this.restartBtn.addEventListener('click', () => this.restartConversation());
        this.voiceBtn.addEventListener('click', () => this.toggleVoiceInput());
        
        this.userInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendMessage();
            }
        });
        
        // Quick action buttons
        document.querySelectorAll('.quick-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const action = e.target.closest('.quick-btn').dataset.action;
                this.handleQuickAction(action);
            });
        });
    }
    
    async loadData() {
        this.showTyping();
        
        try {
            const response = await fetch("/foods");
            if (!response.ok) throw new Error('Network response was not ok');
            
            this.stateData = await response.json();
            console.log("Loaded state data:", this.stateData);
            console.log("State keys:", Object.keys(this.stateData));
            
            this.hideTyping();
            
            // Update stats
            let totalFoods = 0;
            Object.values(this.stateData).forEach(foods => {
                totalFoods += foods.length;
            });
            
            this.totalFoods.textContent = totalFoods;
            this.totalStates.textContent = Object.keys(this.stateData).length;
            
            this.showStateOptions();
        } catch (error) {
            console.error("Error loading data:", error);
            this.hideTyping();
            this.addBotMessage(`
                <div style="color: #e74c3c; padding: 15px; background: #ffeaea; border-radius: 10px; border-left: 4px solid #e74c3c;">
                    <i class="fas fa-exclamation-triangle"></i> <strong>Error loading food data</strong><br>
                    Please check if the backend server is running. Using sample data for now.
                </div>
            `);
            
            // Fallback sample data
            this.stateData = {
                "Bihar": ["Litti Chokha", "Sattu Paratha", "Khaja", "Dal Pitha", "Chana Ghugni"],
                "Tamil Nadu": ["Dosa", "Idli", "Pongal", "Chettinad Chicken"],
                "Maharashtra": ["Vada Pav", "Pav Bhaji", "Misal Pav", "Puran Poli"],
                "Punjab": ["Butter Chicken", "Sarson ka Saag", "Makki di Roti", "Paneer Tikka"]
            };
            
            this.totalFoods.textContent = "17";
            this.totalStates.textContent = "4";
            
            setTimeout(() => this.showStateOptions(), 1000);
        }
    }
    
    showTyping() {
        this.typingIndicator.style.display = 'flex';
        this.chatBox.scrollTop = this.chatBox.scrollHeight;
    }
    
    hideTyping() {
        this.typingIndicator.style.display = 'none';
    }
    
    addMessage(content, type = 'bot') {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}-msg`;
        
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        messageDiv.innerHTML = `
            <div class="message-header">
                <i class="fas fa-${type === 'bot' ? 'robot' : 'user'}"></i>
                <strong>${type === 'bot' ? 'Food Bot' : 'You'}</strong>
                <span class="time">${time}</span>
            </div>
            <div class="message-content">
                ${content}
            </div>
        `;
        
        this.chatBox.appendChild(messageDiv);
        this.chatBox.scrollTop = this.chatBox.scrollHeight;
        
        return messageDiv;
    }
    
    addBotMessage(content) {
        return this.addMessage(content, 'bot');
    }
    
    addUserMessage(content) {
        return this.addMessage(content, 'user');
    }
    
    createButtons(options, callback, icon = 'fas fa-arrow-right') {
        const container = document.createElement('div');
        container.className = 'button-container';
        
        options.forEach(option => {
            const button = document.createElement('button');
            button.innerHTML = `<i class="${icon}"></i> ${option}`;
            button.addEventListener('click', () => {
                container.remove();
                callback(option);
            });
            container.appendChild(button);
        });
        
        this.chatBox.appendChild(container);
        this.chatBox.scrollTop = this.chatBox.scrollHeight;
        
        return container;
    }
    
    // Step 1: Select State
    showStateOptions() {
        this.currentStep = "state";
        this.updateProgressBar();
        
        this.addBotMessage(`
            <strong>🌍 Select Your State</strong><br>
            Choose your state to explore regional delicacies:
        `);
        
        const states = Object.keys(this.stateData);
        this.createButtons(states, (state) => {
            this.selectedState = state;
            this.addUserMessage(`I'm from ${state}`);
            this.showFoodOptions(state);
        }, 'fas fa-map-marker-alt');
    }
    
    // Step 2: Show Food Options
    showFoodOptions(state) {
        this.currentStep = "food";
        this.updateProgressBar();
        
        const foods = this.stateData[state] || [];
        
        if (foods.length === 0) {
            this.addBotMessage(`No specific dishes found for ${state}. Showing popular dishes instead.`);
            this.showPopularDishes();
            return;
        }
        
        this.addBotMessage(`
            <strong>🍽️ Traditional Dishes from ${state}</strong><br>
            Select a dish to see details and place order:
        `);
        
        foods.forEach(food => {
            this.createFoodCard(food, state);
        });
        
        this.createButtons(["Show all states", "Search by name"], (choice) => {
            if (choice === "Show all states") {
                this.showStateOptions();
            } else {
                this.addBotMessage("Type the name of the food you're looking for:");
            }
        }, 'fas fa-utensils');
    }
    
    createFoodCard(foodName, state) {
        const foodId = foodName.toLowerCase().replace(/\s+/g, '-');
        const price = this.getFoodPrice(foodName);
        const imageUrl = this.getFoodImage(foodName);
        const description = this.getFoodDescription(foodName);
        
        const card = document.createElement('div');
        card.className = 'food-card';
        card.id = `food-${foodId}`;
        
        card.innerHTML = `
            <img src="${imageUrl}" alt="${foodName}" class="food-image"
                 onerror="this.src='https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=150&h=150&fit=crop'">
            <div class="food-info">
                <div class="food-name">${foodName}</div>
                <div class="food-description">${description}</div>
                <div class="food-price">${price}</div>
                <small style="color: #999;">from ${state}</small>
            </div>
            <button class="select-btn" onclick="foodBot.selectFood('${foodName}')">
                <i class="fas fa-cart-plus"></i> Select
            </button>
        `;
        
        this.chatBox.appendChild(card);
        this.chatBox.scrollTop = this.chatBox.scrollHeight;
        
        return card;
    }
    
    selectFood(foodName) {
        this.selectedFood = foodName;
        const price = this.getFoodPrice(foodName);
        
        this.addUserMessage(`Selected: ${foodName} - ${price}`);
        this.showOrderConfirm();
    }
    
    // Step 3: Confirm Order
    showOrderConfirm() {
        this.currentStep = "order";
        this.updateProgressBar();
        
        const price = this.getFoodPrice(this.selectedFood);
        const description = this.getFoodDescription(this.selectedFood);
        
        this.addBotMessage(`
            <strong>📋 Order Summary</strong>
            <div style="background: #f8f9fa; padding: 20px; border-radius: 10px; margin: 15px 0;">
                <div style="display: flex; align-items: center; gap: 15px; margin-bottom: 15px;">
                    <img src="${this.getFoodImage(this.selectedFood)}" alt="${this.selectedFood}" 
                         style="width: 80px; height: 80px; border-radius: 10px; object-fit: cover;"
                         onerror="this.src='https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=150&h=150&fit=crop'">
                    <div>
                        <strong style="font-size: 18px;">${this.selectedFood}</strong>
                        <p style="color: #666; margin: 5px 0;">${description}</p>
                        <div style="color: #2ecc71; font-size: 24px; font-weight: bold;">${price}</div>
                    </div>
                </div>
                
                <div style="border-top: 1px solid #e1e1e1; padding-top: 15px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                        <span>State:</span>
                        <strong>${this.selectedState}</strong>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                        <span>Delivery:</span>
                        <strong style="color: #2ecc71;">30-45 minutes</strong>
                    </div>
                    <div style="display: flex; justify-content: space-between;">
                        <span>Delivery Charge:</span>
                        <strong>₹30</strong>
                    </div>
                </div>
            </div>
            <strong>Proceed with this order?</strong>
        `);
        
        this.createButtons(["Yes, proceed to payment", "No, choose different"], (choice) => {
            if (choice.includes("Yes")) {
                this.showPaymentOptions();
            } else {
                this.showFoodOptions(this.selectedState);
            }
        }, 'fas fa-shopping-cart');
    }
    
    // Step 4: Payment Options
    showPaymentOptions() {
        this.currentStep = "payment";
        this.updateProgressBar();
        
        const paymentMethods = [
            { name: "Cash on Delivery", icon: "fas fa-money-bill-wave" },
            { name: "Credit/Debit Card", icon: "fas fa-credit-card" },
            { name: "Google Pay", icon: "fab fa-google-pay" },
            { name: "PhonePe", icon: "fas fa-mobile-alt" },
            { name: "Paytm Wallet", icon: "fas fa-wallet" },
            { name: "Net Banking", icon: "fas fa-university" }
        ];
        
        this.addBotMessage(`
            <strong>💳 Select Payment Method</strong><br>
            Choose how you'd like to pay for your order:
        `);
        
        const container = document.createElement('div');
        container.className = 'button-container';
        
        paymentMethods.forEach(method => {
            const button = document.createElement('button');
            button.innerHTML = `<i class="${method.icon}"></i> ${method.name}`;
            button.addEventListener('click', () => {
                this.selectedPayment = method.name;
                this.addUserMessage(`Payment: ${method.name}`);
                container.remove();
                this.showPaymentConfirm();
            });
            container.appendChild(button);
        });
        
        this.chatBox.appendChild(container);
        this.chatBox.scrollTop = this.chatBox.scrollHeight;
    }
    
    // Step 5: Confirm Payment
    showPaymentConfirm() {
        this.currentStep = "confirm";
        this.updateProgressBar();
        
        const price = this.getFoodPrice(this.selectedFood);
        const totalAmount = this.calculateTotalAmount(price);
        
        this.addBotMessage(`
            <strong>✅ Final Confirmation</strong>
            <div class="order-details-box">
                <strong>Order Details</strong>
                <div>
                    <span>Food Item:</span>
                    <span>${this.selectedFood}</span>
                </div>
                <div>
                    <span>State:</span>
                    <span>${this.selectedState}</span>
                </div>
                <div>
                    <span>Item Price:</span>
                    <span>${price}</span>
                </div>
                <div>
                    <span>Delivery Charge:</span>
                    <span>₹30</span>
                </div>
                <div style="border-top: 1px solid rgba(255,255,255,0.3); padding-top: 10px; margin-top: 10px;">
                    <span><strong>Total Amount:</strong></span>
                    <span><strong>${totalAmount}</strong></span>
                </div>
                <div>
                    <span>Payment Method:</span>
                    <span>${this.selectedPayment}</span>
                </div>
            </div>
            <strong>Confirm and place your order?</strong>
        `);
        
        this.createButtons(["Yes, place order", "No, cancel order"], (choice) => {
            if (choice.includes("Yes")) {
                this.completeOrder(totalAmount);
            } else {
                this.addBotMessage("Order cancelled. Returning to main menu...");
                setTimeout(() => this.showStateOptions(), 2000);
            }
        }, 'fas fa-check-circle');
    }
    
    completeOrder(totalAmount) {
        this.currentStep = "complete";
        this.updateProgressBar();
        
        const orderId = `FB${Date.now().toString().slice(-8)}`;
        const estimatedTime = Math.floor(Math.random() * 15) + 30;
        
        this.orderDetails = {
            id: orderId,
            food: this.selectedFood,
            state: this.selectedState,
            amount: totalAmount,
            payment: this.selectedPayment,
            time: new Date().toLocaleString(),
            status: 'Confirmed'
        };
        
        this.saveOrderToHistory();
        this.updateOrderHistoryUI();
        
        this.addBotMessage(`
            <div class="order-confirmation">
                <i class="fas fa-check-circle"></i>
                <h3>🎉 Order Confirmed!</h3>
                <p>Your order has been successfully placed.</p>
                
                <div class="order-details-box">
                    <strong>Order Details</strong>
                    <div>
                        <span>Order ID:</span>
                        <span>${orderId}</span>
                    </div>
                    <div>
                        <span>Food:</span>
                        <span>${this.selectedFood}</span>
                    </div>
                    <div>
                        <span>State:</span>
                        <span>${this.selectedState}</span>
                    </div>
                    <div>
                        <span>Total Amount:</span>
                        <span>${totalAmount}</span>
                    </div>
                    <div>
                        <span>Payment:</span>
                        <span>${this.selectedPayment}</span>
                    </div>
                    <div>
                        <span>Estimated Delivery:</span>
                        <span>${estimatedTime} minutes</span>
                    </div>
                </div>
                
                <p><i class="fas fa-phone"></i> Need help? Call: 1800-FOODBOT</p>
                <small>You'll receive an SMS confirmation shortly.</small>
            </div>
        `);
        
        // Simulate saving order to backend
        this.saveOrderToBackend();
        
        setTimeout(() => {
            this.addBotMessage("Would you like to order something else?");
            this.createButtons(["Yes, order more", "No, thank you"], (choice) => {
                if (choice.includes("Yes")) {
                    this.showStateOptions();
                } else {
                    this.addBotMessage("Thank you for ordering! Have a delicious day! 😊");
                }
            }, 'fas fa-utensils');
        }, 3000);
    }
    
    // Helper Methods
    getFoodPrice(foodName) {
        const prices = {
            "Litti Chokha": "₹120", "Sattu Paratha": "₹80", "Khaja": "₹50",
            "Dal Pitha": "₹60", "Chana Ghugni": "₹70", "Dosa": "₹90",
            "Idli": "₹40", "Vada Pav": "₹35", "Pav Bhaji": "₹110",
            "Butter Chicken": "₹250", "Paneer Tikka": "₹180",
            "Biryani": "₹200", "Rogan Josh": "₹280", "Fish Curry": "₹150"
        };
        return prices[foodName] || "₹100";
    }
    
    getFoodImage(foodName) {
        const images = {
            "Litti Chokha": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=200&h=200&fit=crop",
            "Sattu Paratha": "https://images.unsplash.com/photo-1563379091339-03246963d9d6?w=200&h=200&fit=crop",
            "Dosa": "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=200&h=200&fit=crop",
            "Vada Pav": "https://images.unsplash.com/photo-1633177310972-6a499b47e3ba?w=200&h=200&fit=crop",
            "Butter Chicken": "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=200&h=200&fit=crop",
            "Biryani": "https://images.unsplash.com/photo-1563379091339-03246963d9d6?w=200&h=200&fit=crop"
        };
        return images[foodName] || "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=200&h=200&fit=crop";
    }
    
    getFoodDescription(foodName) {
        const descriptions = {
            "Litti Chokha": "Traditional Bihari dish with roasted wheat balls and mashed vegetables",
            "Sattu Paratha": "Healthy paratha stuffed with roasted gram flour, a protein-rich meal",
            "Dosa": "Crispy fermented crepe from South India, served with chutney and sambar",
            "Vada Pav": "Mumbai's favorite street food - spicy potato fritter in a soft bun",
            "Butter Chicken": "Creamy tomato-based curry with tender chicken pieces",
            "Biryani": "Fragrant rice dish cooked with aromatic spices and choice of meat"
        };
        return descriptions[foodName] || "Delicious traditional Indian dish with authentic flavors";
    }
    
    calculateTotalAmount(priceStr) {
        const price = parseInt(priceStr.replace('₹', '')) || 100;
        const total = price + 30; // Adding delivery charge
        return `₹${total}`;
    }
    
    updateProgressBar() {
        document.querySelectorAll('.progress-step').forEach(step => {
            step.classList.remove('active');
        });
        
        const stepMap = {
            "state": 1, "food": 2, "order": 3, "payment": 4, "confirm": 5, "complete": 5
        };
        
        const currentStepNum = stepMap[this.currentStep];
        if (currentStepNum) {
            document.querySelector(`.progress-step[data-step="${currentStepNum}"]`).classList.add('active');
        }
    }
    
    // Order History Management
    saveOrderToHistory() {
        let history = JSON.parse(localStorage.getItem('foodbot_orders') || '[]');
        history.unshift(this.orderDetails);
        
        if (history.length > 5) {
            history = history.slice(0, 5);
        }
        
        localStorage.setItem('foodbot_orders', JSON.stringify(history));
    }
    
    loadOrderHistory() {
        const history = JSON.parse(localStorage.getItem('foodbot_orders') || '[]');
        this.updateOrderHistoryUI(history);
    }
    
    updateOrderHistoryUI(history = null) {
        if (!history) {
            history = JSON.parse(localStorage.getItem('foodbot_orders') || '[]');
        }
        
        const orderHistoryDiv = document.getElementById('order-history');
        
        if (history.length === 0) {
            orderHistoryDiv.innerHTML = '<p class="empty-history">No orders yet</p>';
            return;
        }
        
        orderHistoryDiv.innerHTML = history.map(order => `
            <div class="order-item">
                <div class="order-food">${order.food}</div>
                <div class="order-details">
                    ${order.amount} • ${order.time.split(' ')[1]}
                </div>
            </div>
        `).join('');
    }
    
    async saveOrderToBackend() {
        try {
            const response = await fetch('/api/order', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(this.orderDetails)
            });
            
            if (!response.ok) {
                console.error('Failed to save order to backend');
            }
        } catch (error) {
            console.error('Error saving order:', error);
        }
    }
    
    // User Input Handling
    sendMessage() {
        const message = this.userInput.value.trim();
        if (!message) return;
        
        this.addUserMessage(message);
        this.userInput.value = '';
        
        this.processUserMessage(message);
    }
    
    processUserMessage(message) {
        const lowerMsg = message.toLowerCase().trim();
        console.log("Processing message:", message, "Lower:", lowerMsg, "Current step:", this.currentStep);
        
        switch(this.currentStep) {
            case "state":
                console.log("Looking for state:", lowerMsg);
                console.log("Available states:", Object.keys(this.stateData || {}));
                
                // Find state (case-insensitive)
                const stateKeys = Object.keys(this.stateData || {});
                const matchedState = stateKeys.find(state => 
                    state.toLowerCase() === lowerMsg
                );
                
                if (matchedState) {
                    console.log("Found state:", matchedState);
                    this.selectedState = matchedState;
                    this.addUserMessage(`I'm from ${matchedState}`);
                    this.showFoodOptions(matchedState);
                } else {
                    console.log("State not found:", lowerMsg);
                    this.addBotMessage("Please select a state from the options above.");
                }
                break;
                
            case "food":
                console.log("Looking for food:", lowerMsg, "in state:", this.selectedState);
                
                if (this.selectedState && this.stateData[this.selectedState]) {
                    const foods = this.stateData[this.selectedState];
                    console.log("Available foods:", foods);
                    
                    // Find food (case-insensitive)
                    const matchedFood = foods.find(food => 
                        food.toLowerCase() === lowerMsg
                    );
                    
                    if (matchedFood) {
                        console.log("Found food:", matchedFood);
                        this.selectedFood = matchedFood;
                        const price = this.getFoodPrice(matchedFood);
                        this.addUserMessage(`Selected: ${matchedFood} - ${price}`);
                        this.showOrderConfirm();
                    } else {
                        console.log("Food not found:", lowerMsg);
                        this.addBotMessage("Food not found. Please select from the options above.");
                    }
                } else {
                    console.log("No state selected or no foods available");
                    this.addBotMessage("Please select a state first.");
                }
                break;
                
            case "order":
                console.log("Order confirmation response:", lowerMsg);
                
                this.addUserMessage(message);
                
                if (lowerMsg.includes('yes') || lowerMsg.includes('ok') || lowerMsg.includes('proceed')) {
                    this.showPaymentOptions();
                } else {
                    this.showFoodOptions(this.selectedState);
                }
                break;
                
            case "payment":
                console.log("Payment selection:", lowerMsg);
                
                const paymentMethods = ["cash", "card", "google pay", "phonepe", "paytm", "net banking"];
                const selectedPayment = paymentMethods.find(method => lowerMsg.includes(method));
                
                if (selectedPayment) {
                    let displayName = selectedPayment;
                    if (selectedPayment === "cash") displayName = "Cash";
                    if (selectedPayment === "card") displayName = "Credit Card";
                    if (selectedPayment === "google pay") displayName = "Google Pay";
                    if (selectedPayment === "phonepe") displayName = "PhonePe";
                    if (selectedPayment === "paytm") displayName = "Paytm";
                    if (selectedPayment === "net banking") displayName = "Net Banking";
                    
                    this.selectedPayment = displayName;
                    this.addUserMessage(`Payment: ${displayName}`);
                    this.showPaymentConfirm();
                } else {
                    this.addBotMessage("Please select a payment method from the options.");
                }
                break;
                
            case "confirm":
                console.log("Final confirmation:", lowerMsg);
                
                this.addUserMessage(message);
                
                if (lowerMsg.includes('yes') || lowerMsg.includes('confirm')) {
                    const price = this.getFoodPrice(this.selectedFood);
                    const totalAmount = this.calculateTotalAmount(price);
                    this.completeOrder(totalAmount);
                } else {
                    this.addBotMessage("Order cancelled. Returning to main menu...");
                    setTimeout(() => this.showStateOptions(), 2000);
                }
                break;
                
            default:
                console.log("Unknown step:", this.currentStep);
                this.addBotMessage("Please use the buttons to continue.");
        }
    }
    
    handleQuickAction(action) {
        switch(action) {
            case "restart":
                this.restartConversation();
                break;
                
            case "menu":
                this.addBotMessage(`
                    <strong>📋 Food Bot Menu</strong><br>
                    1. Select State - Choose your region<br>
                    2. Choose Food - Browse traditional dishes<br>
                    3. Confirm Order - Review your selection<br>
                    4. Make Payment - Choose payment method<br>
                    5. Order Complete - Get confirmation
                `);
                break;
                
            case "help":
                this.addBotMessage(`
                    <strong>❓ Need Help?</strong><br>
                    • Click buttons or type your selections<br>
                    • Press Enter to send messages<br>
                    • Use quick action buttons below<br>
                    • Your recent orders are saved<br>
                    • Contact: 1800-FOODBOT (24/7)
                `);
                break;
                
            case "states":
                this.showStateOptions();
                break;
        }
    }
    
    toggleVoiceInput() {
        if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
            this.addBotMessage("Voice input is not supported in your browser.");
            return;
        }
        
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        
        recognition.lang = 'en-US';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        
        recognition.start();
        
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            this.userInput.value = transcript;
            this.sendMessage();
        };
        
        recognition.onspeechend = () => {
            recognition.stop();
        };
        
        recognition.onerror = (event) => {
            console.error('Speech recognition error', event.error);
        };
    }
    
    restartConversation() {
        this.chatBox.innerHTML = `
            <div class="welcome-message">
                <div class="message bot-msg">
                    <div class="message-header">
                        <i class="fas fa-robot"></i>
                        <strong>Food Bot</strong>
                        <span class="time">Just now</span>
                    </div>
                    <div class="message-content">
                        <strong>Welcome to Food Bot! 🍽️</strong><br>
                        I'll help you order delicious regional foods from across India. Let's start by selecting your state.
                    </div>
                </div>
            </div>
        `;
        
        this.selectedState = "";
        this.selectedFood = "";
        this.selectedPayment = "";
        this.currentStep = "state";
        this.orderDetails = {};
        
        this.showStateOptions();
        this.updateProgressBar();
    }
    
    showPopularDishes() {
        const popularDishes = [
            "Biryani", "Butter Chicken", "Dosa", "Paneer Tikka", 
            "Rogan Josh", "Vada Pav", "Pav Bhaji", "Fish Curry"
        ];
        
        this.addBotMessage(`
            <strong>🌟 Popular Indian Dishes</strong><br>
            Select from these popular dishes:
        `);
        
        popularDishes.forEach(dish => {
            this.createFoodCard(dish, "India");
        });
    }
}

// Initialize Food Bot when page loads
let foodBot;

document.addEventListener('DOMContentLoaded', () => {
    foodBot = new FoodBot();
    
    // Make selectFood method available globally for onclick handlers
    window.foodBot = foodBot;
});

// ===== TYPING SUGGESTIONS =====
let foodBotInstance = null;

// Initialize typing suggestions when page loads
document.addEventListener('DOMContentLoaded', function() {
    // Wait for foodBot to be created
    setTimeout(initTypingSuggestions, 1500);
});

function initTypingSuggestions() {
    // Get the foodBot instance from window
    foodBotInstance = window.foodBot;
    
    if (!foodBotInstance) {
        console.log("Waiting for foodBot to initialize...");
        setTimeout(initTypingSuggestions, 500);
        return;
    }
    
    console.log("FoodBot found, setting up typing suggestions...");
    
    const input = document.getElementById('user-input');
    const suggestionsDiv = document.getElementById('typing-suggestions');
    
    if (!input || !suggestionsDiv) {
        console.error("Input or suggestions div not found!");
        return;
    }
    
    let typingTimeout;
    
    // Show suggestions when typing
    input.addEventListener('input', function() {
        clearTimeout(typingTimeout);
        
        const text = this.value.trim();
        
        if (text.length === 0) {
            hideSuggestions();
            return;
        }
        
        typingTimeout = setTimeout(() => {
            showRelevantSuggestions(text);
        }, 300);
    });
    
    // Show suggestions when clicked
    input.addEventListener('focus', function() {
        if (this.value.trim().length === 0) {
            showDefaultSuggestions();
        }
    });
    
    // Hide when clicking outside
    input.addEventListener('blur', function() {
        setTimeout(() => {
            suggestionsDiv.classList.remove('show');
        }, 200);
    });
    
    console.log("Typing suggestions initialized!");
}

// Show default suggestions based on current step
function showDefaultSuggestions() {
    if (!foodBotInstance) {
        console.log("No foodBot instance yet");
        return;
    }
    
    const suggestions = [];
    
    if (foodBotInstance.currentStep === "state") {
        // Get first 6 states
        const states = Object.keys(foodBotInstance.stateData || {});
        states.slice(0, 6).forEach(state => {
            suggestions.push({
                text: state,
                icon: 'fas fa-map-marker-alt'
            });
        });
    } 
    else if (foodBotInstance.currentStep === "food" && foodBotInstance.selectedState) {
        // Get foods for selected state
        const foods = foodBotInstance.stateData[foodBotInstance.selectedState] || [];
        foods.slice(0, 6).forEach(food => {
            suggestions.push({
                text: food,
                icon: 'fas fa-utensils'
            });
        });
    }
    else if (foodBotInstance.currentStep === "order" || foodBotInstance.currentStep === "confirm") {
        suggestions.push(
            { text: "Yes", icon: 'fas fa-check' },
            { text: "No", icon: 'fas fa-times' },
            { text: "Confirm", icon: 'fas fa-check-circle' },
            { text: "Cancel", icon: 'fas fa-ban' }
        );
    }
    else if (foodBotInstance.currentStep === "payment") {
        suggestions.push(
            { text: "Cash", icon: 'fas fa-money-bill' },
            { text: "Credit Card", icon: 'fas fa-credit-card' },
            { text: "Google Pay", icon: 'fab fa-google-pay' },
            { text: "Paytm", icon: 'fas fa-wallet' },
            { text: "PhonePe", icon: 'fas fa-mobile-alt' }
        );
    }
    
    displaySuggestions(suggestions);
}

// Show filtered suggestions based on search
function showRelevantSuggestions(searchText) {
    if (!foodBotInstance) return;
    
    const search = searchText.toLowerCase();
    const suggestions = [];
    
    if (foodBotInstance.currentStep === "state") {
        // Filter states that contain the search text
        const states = Object.keys(foodBotInstance.stateData || {});
        states.forEach(state => {
            if (state.toLowerCase().includes(search)) {
                suggestions.push({
                    text: state,
                    icon: 'fas fa-map-marker-alt'
                });
            }
        });
    }
    else if (foodBotInstance.currentStep === "food" && foodBotInstance.selectedState) {
        // Filter foods that contain the search text
        const foods = foodBotInstance.stateData[foodBotInstance.selectedState] || [];
        foods.forEach(food => {
            if (food.toLowerCase().includes(search)) {
                suggestions.push({
                    text: food,
                    icon: 'fas fa-utensils'
                });
            }
        });
    }
    else if (foodBotInstance.currentStep === "payment") {
        const payments = ["Cash", "Credit Card", "Google Pay", "Paytm", "PhonePe", "Net Banking"];
        payments.forEach(payment => {
            if (payment.toLowerCase().includes(search)) {
                suggestions.push({
                    text: payment,
                    icon: getPaymentIcon(payment)
                });
            }
        });
    }
    else if (foodBotInstance.currentStep === "order" || foodBotInstance.currentStep === "confirm") {
        const actions = ["Yes", "No", "Confirm", "Cancel", "Proceed"];
        actions.forEach(action => {
            if (action.toLowerCase().includes(search)) {
                suggestions.push({
                    text: action,
                    icon: getActionIcon(action)
                });
            }
        });
    }
    
    // If no matches, show default
    if (suggestions.length === 0) {
        showDefaultSuggestions();
    } else {
        displaySuggestions(suggestions.slice(0, 6));
    }
}

// Display suggestions in container
function displaySuggestions(suggestions) {
    const container = document.getElementById('typing-suggestions');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (!suggestions || suggestions.length === 0) {
        container.classList.remove('show');
        return;
    }
    
    suggestions.forEach(item => {
        const chip = document.createElement('div');
        chip.className = 'suggestion-chip';
        chip.innerHTML = `<i class="${item.icon}"></i> ${item.text}`;
        
        chip.addEventListener('click', function() {
            selectSuggestion(item.text);
        });
        
        container.appendChild(chip);
    });
    
    container.classList.add('show');
}

// Select a suggestion
function selectSuggestion(text) {
    console.log("Selected suggestion:", text);
    
    // Put the text in input field
    const input = document.getElementById('user-input');
    if (input) {
        input.value = text;
        input.focus();
    }
    
    // Hide suggestions
    hideSuggestions();
    
    // Wait a bit then trigger sendMessage
    setTimeout(() => {
        if (foodBotInstance && foodBotInstance.sendMessage) {
            foodBotInstance.sendMessage();
        }
    }, 150);
}

// Hide suggestions
function hideSuggestions() {
    const container = document.getElementById('typing-suggestions');
    if (container) {
        container.classList.remove('show');
    }
}

// Helper function for payment icons
function getPaymentIcon(payment) {
    if (payment.includes('Cash')) return 'fas fa-money-bill';
    if (payment.includes('Card')) return 'fas fa-credit-card';
    if (payment.includes('Google')) return 'fab fa-google-pay';
    if (payment.includes('Phone')) return 'fas fa-mobile-alt';
    if (payment.includes('Net')) return 'fas fa-university';
    return 'fas fa-wallet';
}

// Helper function for action icons
function getActionIcon(action) {
    if (action === 'Yes' || action === 'Confirm') return 'fas fa-check-circle';
    if (action === 'No' || action === 'Cancel') return 'fas fa-times-circle';
    if (action === 'Proceed') return 'fas fa-arrow-right';
    return 'fas fa-comment';
}

// Update suggestions when step changes
function updateStepSuggestions() {
    const input = document.getElementById('user-input');
    if (input && input.value.trim() === '') {
        showDefaultSuggestions();
    }
}

// ===== MONKEY PATCH FOODBOT METHODS =====
const originalMethods = {
    showStateOptions: FoodBot.prototype.showStateOptions,
    showFoodOptions: FoodBot.prototype.showFoodOptions,
    showOrderConfirm: FoodBot.prototype.showOrderConfirm,
    showPaymentOptions: FoodBot.prototype.showPaymentOptions,
    showPaymentConfirm: FoodBot.prototype.showPaymentConfirm,
    sendMessage: FoodBot.prototype.sendMessage,
    restartConversation: FoodBot.prototype.restartConversation
};

// Override showStateOptions
FoodBot.prototype.showStateOptions = function() {
    const result = originalMethods.showStateOptions.call(this);
    setTimeout(updateStepSuggestions, 100);
    return result;
};

// Override showFoodOptions
FoodBot.prototype.showFoodOptions = function(state) {
    const result = originalMethods.showFoodOptions.call(this, state);
    setTimeout(updateStepSuggestions, 100);
    return result;
};

// Override showOrderConfirm
FoodBot.prototype.showOrderConfirm = function() {
    const result = originalMethods.showOrderConfirm.call(this);
    setTimeout(updateStepSuggestions, 100);
    return result;
};

// Override showPaymentOptions
FoodBot.prototype.showPaymentOptions = function() {
    const result = originalMethods.showPaymentOptions.call(this);
    setTimeout(updateStepSuggestions, 100);
    return result;
};

// Override showPaymentConfirm
FoodBot.prototype.showPaymentConfirm = function() {
    const result = originalMethods.showPaymentConfirm.call(this);
    setTimeout(updateStepSuggestions, 100);
    return result;
};

// Override sendMessage to hide suggestions
FoodBot.prototype.sendMessage = function() {
    hideSuggestions();
    return originalMethods.sendMessage.call(this);
};

// Override restartConversation to hide suggestions
FoodBot.prototype.restartConversation = function() {
    hideSuggestions();
    return originalMethods.restartConversation.call(this);
};

console.log("Food Bot with typing suggestions loaded");