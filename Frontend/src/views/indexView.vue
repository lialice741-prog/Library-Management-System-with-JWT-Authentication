<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from "vue-router";

const router = useRouter();

const highlightedBooks = ref([]);
const latestBooks = ref([]);
const trendingBooks = ref([]);
const hotBooks = ref([]);
const loading = ref(false);
const error = ref('');
const currentUser = ref(null);

const checkAuthStatus = () => {
  const token = localStorage.getItem('token');
  const userData = localStorage.getItem('user');

  if (token && userData) {
    try {
      currentUser.value = JSON.parse(userData);
    } catch (e) {
      console.error('Error parsing user data:', e);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  }
};

onMounted(async () => {
  checkAuthStatus();
  await loadInitialData();
});

const getUserDisplayName = () => {
  if (!currentUser.value) return '';

  if (currentUser.value.firstName && currentUser.value.lastName) {
    return `${currentUser.value.firstName} ${currentUser.value.lastName}`;
  }

  return currentUser.value.email || 'User';
};

const loadInitialData = async () => {
  loading.value = true;
  error.value = '';

  try {
    const [latestResponse, highlightedResponse, trendingResponse, hotResponse] = await Promise.all([
      fetch('/api/books?limit=6&sortBy=createdAt&sortOrder=desc'),
      fetch('/api/books?isHighlighted=true&limit=3&sortBy=createdAt&sortOrder=desc'),
      fetch('/api/books?limit=6&sortBy=trending'),
      fetch('/api/books?limit=6&sortBy=hot')
    ]);

    if (latestResponse.ok) {
      const latestData = await latestResponse.json();
      latestBooks.value = latestData.books || [];
    } else {
      throw new Error('Cannot load latest books');
    }

    if (highlightedResponse.ok) {
      const highlightedData = await highlightedResponse.json();
      highlightedBooks.value = highlightedData.books || [];
    }

    if (trendingResponse.ok) {
      const trendingData = await trendingResponse.json();
      trendingBooks.value = trendingData.books || [];
    } else {
      trendingBooks.value = [];
    }

    if (hotResponse.ok) {
      const hotData = await hotResponse.json();
      hotBooks.value = hotData.books || [];
    } else {
      hotBooks.value = [];
    }

  } catch (err) {
    error.value = err.message || 'Cannot load book data';
    console.error('Error loading data:', err);
  } finally {
    loading.value = false;
  }
};

const viewBookDetail = function(bookId) {
  router.push(`/book/detail/${bookId}`);
};

const viewBooks = function() {
  router.push('/books');
};

const viewSearch = function() {
  router.push('/search');
};

const viewLogin = function() {
  router.push('/login');
};

const logout = async function() {
  const token = localStorage.getItem('token');

  if (token) {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
    } catch (err) {
      console.error('Logout API error:', err);
    }
  }

  localStorage.removeItem('token');
  localStorage.removeItem('user');
  currentUser.value = null;
  window.location.reload();
};

</script>

<template>
  <main>
    <nav class="navbar navbar-expand-lg bg-body-tertiary">
      <div class="container-fluid">
        <a class="navbar-brand">Online library</a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarSupportedContent"
          aria-controls="navbarSupportedContent" aria-expanded="false" aria-label="Toggle navigation">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="navbarSupportedContent">
          <ul class="navbar-nav me-auto mb-2 mb-lg-0">
            <li class="nav-item">
              <a class="nav-link active" aria-current="page" href="#" @click.prevent>Home</a>
            </li>
            <li class="nav-item">
              <a class="nav-link" href="#" @click.prevent="viewBooks">Books</a>
            </li>
            <li class="nav-item">
              <a class="nav-link" href="#" @click.prevent="viewSearch">Search</a>
            </li>
            <li v-if="currentUser && currentUser.role === 'admin'" class="nav-item">
              <router-link class="nav-link" to="/admin/users">Users</router-link>
            </li>
          </ul>

          <div class="d-flex">
            <template v-if="currentUser">
              <span class="navbar-text me-3">
                Welcome, {{ getUserDisplayName() }}
              </span>
              <button class="btn btn-primary me-2" @click="logout">
                Logout
              </button>
            </template>
            <template v-else>
              <button class="btn btn-primary me-2" @click="viewLogin">
                Login
              </button>
            </template>
          </div>
        </div>
      </div>
    </nav>

    <!-- error msg -->
    <div v-if="error" class="alert alert-warning m-3" role="alert">
      <strong>Error:</strong> {{ error }}
    </div>

    <div v-if="loading" class="text-center p-4">
      <div class="spinner-border" role="status">
      </div>
      <p class="mt-2">Loading...</p>
    </div>

    <div v-if="!loading">
      <div id="carouselExample" class="carousel slide mb-4">
        <div class="carousel-inner">
          <div
            v-for="(book, index) in highlightedBooks"
            :key="book._id"
            class="carousel-item"
            :class="{ active: index === 0 }"
          >
            <img
              :src="book.coverImage"
              class="d-block w-100"
              style="height: 350px; object-fit: cover;"
              :alt="book.title"
            >
          </div>
        </div>

        <button class="carousel-control-prev" type="button" data-bs-target="#carouselExample" data-bs-slide="prev">
          <span class="carousel-control-prev-icon" aria-hidden="true"></span>
          <span class="visually-hidden">Previous</span>
        </button>

        <button class="carousel-control-next" type="button" data-bs-target="#carouselExample" data-bs-slide="next">
          <span class="carousel-control-next-icon" aria-hidden="true"></span>
          <span class="visually-hidden">Next</span>
        </button>
      </div>

      <nav>
        <div class="nav nav-tabs" id="nav-tab" role="tablist">
          <button class="nav-link active" id="nav-new-tab" data-bs-toggle="tab" data-bs-target="#nav-new" type="button"
            role="tab" aria-controls="nav-new" aria-selected="true">New</button>
          <button class="nav-link" id="nav-trending-tab" data-bs-toggle="tab" data-bs-target="#nav-trending" type="button"
            role="tab" aria-controls="nav-trending" aria-selected="false">Trending</button>
          <button class="nav-link" id="nav-hot-tab" data-bs-toggle="tab" data-bs-target="#nav-hot" type="button"
            role="tab" aria-controls="nav-hot" aria-selected="false">Hot</button>
        </div>
      </nav>

      <div class="tab-content" id="nav-tabContent">
        <!-- New -->
        <div class="tab-pane fade show active" id="nav-new" role="tabpanel" aria-labelledby="nav-new-tab" tabindex="0">
          <div v-if="latestBooks.length > 0">
            <div
              v-for="book in latestBooks"
              :key="book._id"
              class="card border-0 mb-2"
              @click="viewBookDetail(book._id)"
              style="cursor: pointer;"
            >
              <div class="d-flex align-items-start p-2">
                <img
                  :src="book.coverImage"
                  class="img-fluid me-3 flex-shrink-0"
                  :alt="book.title"
                  style="width: 64px; height: 64px; object-fit: cover;"
                >
                <div class="flex-grow-1">
                  <h5 class="card-title mb-1">{{ book.title }}</h5>
                  <p class="card-text mb-1 text-muted small">{{ book.description }}</p>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="text-center py-4">
            <p class="text-muted">No books available</p>
          </div>
        </div>

        <!-- Trending -->
        <div class="tab-pane fade" id="nav-trending" role="tabpanel" aria-labelledby="nav-trending-tab" tabindex="0">
          <div v-if="trendingBooks.length > 0">
            <div
              v-for="book in trendingBooks"
              :key="book._id"
              class="card border-0 mb-2"
              @click="viewBookDetail(book._id)"
              style="cursor: pointer;"
            >
              <div class="d-flex align-items-start p-2">
                <img
                  :src="book.coverImage"
                  class="img-fluid me-3 flex-shrink-0"
                  :alt="book.title"
                  style="width: 64px; height: 64px; object-fit: cover;"
                >
                <div class="flex-grow-1">
                  <h5 class="card-title mb-1">{{ book.title }}</h5>
                  <p class="card-text mb-1 text-muted small">{{ book.description }}</p>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="text-center py-4">
            <p class="text-muted">No trending books available</p>
          </div>
        </div>

        <!-- Hot -->
        <div class="tab-pane fade" id="nav-hot" role="tabpanel" aria-labelledby="nav-hot-tab" tabindex="0">
          <div v-if="hotBooks.length > 0">
            <div
              v-for="book in hotBooks"
              :key="book._id"
              class="card border-0 mb-2"
              @click="viewBookDetail(book._id)"
              style="cursor: pointer;"
            >
              <div class="d-flex align-items-start p-2">
                <img
                  :src="book.coverImage"
                  class="img-fluid me-3 flex-shrink-0"
                  :alt="book.title"
                  style="width: 64px; height: 64px; object-fit: cover;"
                >
                <div class="flex-grow-1">
                  <h5 class="card-title mb-1">{{ book.title }}</h5>
                  <p class="card-text mb-1 text-muted small">{{ book.description }}</p>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="text-center py-4">
            <p class="text-muted">No hot books available</p>
          </div>
        </div>
      </div>
    </div>
  </main>
</template>
