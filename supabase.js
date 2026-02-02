// SUPABASE CONFIGURATION
// Replace these with your actual Supabase credentials
const SUPABASE_URL = "https://nztrrqbsjemczkfjvtcs.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im56dHJycWJzamVtY3prZmp2dGNzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk5OTg1NzcsImV4cCI6MjA4NTU3NDU3N30.Ca-rRUfgbxaQ9ry8iIcDHUvFGErJzZ06iiKMvEQJS1s";

// Initialize Supabase client
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Supabase utility functions
const db = {
  // Get all listings with optional filters
  async getListings(filters = {}) {
    let query = supabase
      .from("listings")
      .select("*")
      .order("created_at", { ascending: false });

    if (filters.location) {
      query = query.eq("location", filters.location);
    }
    if (filters.category) {
      query = query.eq("category", filters.category);
    }

    const { data, error } = await query;
    if (error) {
      console.error("Error fetching listings:", error);
      return [];
    }
    return data;
  },

  // Create a new listing
  async createListing(listing) {
    const { data, error } = await supabase
      .from("listings")
      .insert([listing])
      .select()
      .single();

    if (error) {
      console.error("Error creating listing:", error);
      throw error;
    }
    return data;
  },

  // Update listing hearts
  async updateHearts(listingId, hearts) {
    const { error } = await supabase
      .from("listings")
      .update({ hearts })
      .eq("id", listingId);

    if (error) {
      console.error("Error updating hearts:", error);
    }
  },

  // Upload image to storage
  async uploadImage(file, listingId) {
    const fileName = `${listingId}/${Date.now()}_${file.name}`;
    const { data, error } = await supabase.storage
      .from("listing-images")
      .upload(fileName, file);

    if (error) {
      console.error("Error uploading image:", error);
      throw error;
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from("listing-images")
      .getPublicUrl(fileName);

    return urlData.publicUrl;
  },
};

// Make available globally
window.db = db;
window.supabaseClient = supabase;
