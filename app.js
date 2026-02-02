// Main application state
let currentUser = localStorage.getItem("smartUser") || null;
let currentImages = [];
let currentImageIndex = 0;
let currentListingId = null;
let selectedFiles = [];

// App State Management
function showHome() {
  document.getElementById("homeScreen").style.display = "block";
  document.getElementById("postScreen").classList.remove("active");
  document.getElementById("loginScreen").classList.remove("active");

  // Update nav buttons
  document
    .querySelectorAll(".nav-btn")
    .forEach((btn) => btn.classList.remove("active"));
  document.querySelectorAll(".nav-btn")[0].classList.add("active");

  loadListings();
}

function showPost() {
  if (!currentUser) {
    // Show login screen if no user
    document.getElementById("homeScreen").style.display = "none";
    document.getElementById("postScreen").classList.remove("active");
    document.getElementById("loginScreen").classList.add("active");
  } else {
    // Show post form
    document.getElementById("homeScreen").style.display = "none";
    document.getElementById("postScreen").classList.add("active");
    document.getElementById("loginScreen").classList.remove("active");

    // Update nav buttons
    document
      .querySelectorAll(".nav-btn")
      .forEach((btn) => btn.classList.remove("active"));
    document.querySelectorAll(".nav-btn")[1].classList.add("active");
  }
}

function login() {
  const userName = document.getElementById("userName").value.trim();

  if (!userName) {
    showNotification("Please enter your name");
    return;
  }

  currentUser = userName;
  localStorage.setItem("smartUser", currentUser);
  showNotification(`Welcome, ${userName}!`);
  showPost();
}

function previewImages() {
  const files = document.getElementById("imageUpload").files;
  const preview = document.getElementById("imagePreview");
  selectedFiles = Array.from(files);
  preview.innerHTML = "";

  for (let i = 0; i < Math.min(files.length, 5); i++) {
    const reader = new FileReader();
    reader.onload = function (e) {
      const img = document.createElement("img");
      img.src = e.target.result;
      img.className = "image-preview-item";
      preview.appendChild(img);
    };
    reader.readAsDataURL(files[i]);
  }
}

async function postItem() {
  const title = document.getElementById("itemTitle").value.trim();
  const price = document.getElementById("itemPrice").value.trim();
  const category = document.getElementById("itemCategory").value;
  const location = document.getElementById("itemLocation").value;
  const phone = document.getElementById("whatsappNumber").value.trim();
  const sellerName = document.getElementById("sellerName").value.trim();

  // Validation
  if (!title) {
    showNotification("Please enter item title");
    return;
  }

  if (!price || isNaN(price) || Number(price) <= 0) {
    showNotification("Please enter valid price");
    return;
  }

  if (!phone.match(/^260[0-9]{9}$/)) {
    showNotification("Please enter valid WhatsApp number (260XXXXXXXXX)");
    return;
  }

  if (!sellerName) {
    showNotification("Please enter your name");
    return;
  }

  if (selectedFiles.length === 0) {
    showNotification("Please add at least one photo");
    return;
  }

  if (selectedFiles.length > 5) {
    showNotification("Maximum 5 photos allowed");
    return;
  }

  try {
    showNotification("Creating listing...");

    // Generate a unique ID for this listing
    const listingId =
      "listing_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);

    // Upload images
    const imageUrls = [];
    for (const file of selectedFiles) {
      const imageUrl = await db.uploadImage(file, listingId);
      imageUrls.push(imageUrl);
    }

    // Create listing object
    const newListing = {
      id: listingId,
      title: title,
      price: Number(price),
      category: category,
      location: location,
      images: imageUrls,
      hearts: 0,
      phone: phone,
      seller: sellerName,
      created_at: new Date().toISOString(),
    };

    // Save to Supabase
    await db.createListing(newListing);

    // Reset form
    document.getElementById("itemTitle").value = "";
    document.getElementById("itemPrice").value = "";
    document.getElementById("whatsappNumber").value = "";
    document.getElementById("sellerName").value = "";
    document.getElementById("imageUpload").value = "";
    document.getElementById("imagePreview").innerHTML = "";
    selectedFiles = [];

    showNotification("Listing posted successfully!");
    showHome();
  } catch (error) {
    console.error("Error posting item:", error);
    showNotification("Failed to post listing. Please try again.");
  }
}

async function loadListings() {
  const feed = document.getElementById("feed");
  const locationFilter = document.getElementById("locationFilter").value;
  const categoryFilter = document.getElementById("categoryFilter").value;

  feed.innerHTML = '<div class="loading">Loading listings...</div>';

  try {
    const filters = {};
    if (locationFilter) filters.location = locationFilter;
    if (categoryFilter) filters.category = categoryFilter;

    const listings = await db.getListings(filters);

    if (listings.length === 0) {
      feed.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🛍️</div>
          <h3>No listings found</h3>
          <p>Try changing filters or be the first to post!</p>
          <button class="submit-btn" style="margin-top:20px;width:auto;" onclick="showPost()">
            Post First Listing
          </button>
        </div>
      `;
      return;
    }

    feed.innerHTML = listings
      .map((listing) => {
        // Get liked status from localStorage
        const likedItems = JSON.parse(localStorage.getItem("smartLikes")) || [];
        const isLiked = likedItems.includes(listing.id);

        return `
          <div class="card" data-id="${listing.id}">
            <img src="${listing.images?.[0] || "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=400&h=300&fit=crop"}" 
                 class="card-image" 
                 alt="${listing.title}"
                 onclick="openViewer('${listing.id}')">
            
            <div class="card-content">
              <div class="card-title">${listing.title}</div>
              <div class="card-price">ZMW ${listing.price.toLocaleString()}</div>
              
              <div class="card-details">
                <span>${listing.category}</span>
                <span>${listing.location}</span>
                ${isNew(listing.created_at) ? '<span style="background:#ffeb3b;color:#333;">NEW</span>' : ""}
              </div>
              
              <div class="card-actions">
                <div>
                  <button class="heart-btn ${isLiked ? "liked" : ""}" 
                          onclick="toggleLike('${listing.id}', ${listing.hearts || 0})">
                    ❤️
                  </button>
                  <span class="heart-count">${listing.hearts || 0}</span>
                </div>
                
                <button class="whatsapp-btn" onclick="contactSeller('${listing.phone}', '${listing.title}')">
                  <i class="fab fa-whatsapp"></i> WhatsApp
                </button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  } catch (error) {
    console.error("Error loading listings:", error);
    feed.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">⚠️</div>
        <h3>Failed to load listings</h3>
        <p>Please check your connection and try again.</p>
      </div>
    `;
  }
}

async function toggleLike(listingId, currentHearts) {
  try {
    // Update localStorage
    let likedItems = JSON.parse(localStorage.getItem("smartLikes")) || [];

    if (likedItems.includes(listingId)) {
      // Unlike
      likedItems = likedItems.filter((id) => id !== listingId);
      await db.updateHearts(listingId, currentHearts - 1);
    } else {
      // Like
      likedItems.push(listingId);
      await db.updateHearts(listingId, currentHearts + 1);
    }

    localStorage.setItem("smartLikes", JSON.stringify(likedItems));

    // Reload listings to show updated hearts
    loadListings();
  } catch (error) {
    console.error("Error toggling like:", error);
  }
}

function isNew(dateString) {
  const listingDate = new Date(dateString);
  const now = new Date();
  const diffHours = (now - listingDate) / (1000 * 60 * 60);
  return diffHours < 24;
}

function contactSeller(phone, itemTitle) {
  const message = `Hi, I'm interested in your "${itemTitle}" on SMART.LISTINGS`;
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank");
}

function openViewer(listingId) {
  // This would need to fetch the specific listing to get all images
  // For now, we'll just show a message
  showNotification("Tap WhatsApp to contact seller directly");
}

function closeViewer() {
  document.getElementById("imageViewer").classList.remove("active");
  currentImages = [];
  currentImageIndex = 0;
  currentListingId = null;
}

function nextImage() {
  if (currentImages.length === 0) return;
  currentImageIndex = (currentImageIndex + 1) % currentImages.length;
  updateViewer();
}

function prevImage() {
  if (currentImages.length === 0) return;
  currentImageIndex =
    (currentImageIndex - 1 + currentImages.length) % currentImages.length;
  updateViewer();
}

function updateViewer() {
  // Implementation would need the specific listing's images
}

function showNotification(message) {
  const notification = document.getElementById("notification");
  notification.textContent = message;
  notification.classList.add("active");

  setTimeout(() => {
    notification.classList.remove("active");
  }, 3000);
}

// Initialize app
document.addEventListener("DOMContentLoaded", function () {
  // Set up event listeners for filters
  document
    .getElementById("locationFilter")
    .addEventListener("change", loadListings);
  document
    .getElementById("categoryFilter")
    .addEventListener("change", loadListings);

  // Load initial data
  showHome();
});
