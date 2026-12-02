<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from "vue-router";
import { getCurrentUser, logout } from '../utils/auth.js';
import { authFetch } from '../utils/request.js';

const router = useRouter();
const route = useRoute();
const currentUser = ref(getCurrentUser());

const books = ref([]);
const page = ref(1);
const limit = ref(4);
const total = ref(0);
const searchQuery = ref('');
const selectedCategory = ref('');
const selectedLocation = ref('');
const categories = ref([]);
const loading = ref(false);
const error = ref('');

const totalPages = computed(() => {
  return Math.ceil(total.value / limit.value);
});

const viewLogin = () => {
  router.push('/login');
};

const handleLogout = async () => {
  await logout();
  currentUser.value = null;
  router.push('/');
};

const displayedPages = computed(() => {
  const totalPagesValue = totalPages.value;
  if (totalPagesValue <= 3) {
    return Array.from({ length: totalPagesValue }, (_, i) => i + 1);
  }

  if (page.value === 1) {
    return [1, 2, 3];
  } else if (page.value === totalPagesValue) {
    return [totalPagesValue - 2, totalPagesValue - 1, totalPagesValue];
  } else {
    return [page.value - 1, page.value, page.value + 1];
  }
});

onMounted(async () => {
  router.afterEach(() => {
    currentUser.value = getCurrentUser();
  });

  await loadBooks();
  await loadCategories();

  const urlParams = new URLSearchParams(window.location.search);
  const urlPage = parseInt(urlParams.get('page'));
  if (urlPage && urlPage > 0) {
    page.value = urlPage;
  }

  const urlKeyword = urlParams.get('keyword');
  const urlCategory = urlParams.get('category');
  const urlLocation = urlParams.get('location');

  if (urlKeyword || urlCategory || urlLocation) {
    searchQuery.value = urlKeyword || '';
    selectedCategory.value = urlCategory || '';
    selectedLocation.value = urlLocation || '';
    await loadBooks();
  }
});

const loadBooks = async function() {
  loading.value = true;
  error.value = '';

  try {
    const params = new URLSearchParams({
      page: page.value,
      limit: limit.value
    });

    if (searchQuery.value) {
      params.append('keyword', searchQuery.value);
    }

    if (selectedCategory.value) {
      params.append('category', selectedCategory.value);
    }

    if (selectedLocation.value) {
      params.append('location', selectedLocation.value);
    }

    const response = await authFetch(`/api/books?${params}`);

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    books.value = data.books || [];
    total.value = data.total || 0;

  } catch (err) {
    console.error('Error loading books:', err);
    error.value = err.message || 'Failed to load books. Please try again.';
    books.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const loadCategories = async function() {
  try {
    const response = await authFetch('/api/books?limit=1000');

    if (response.ok) {
      const data = await response.json();
      const uniqueCategories = [...new Set(data.books.map(book => book.category).filter(Boolean))];
      categories.value = uniqueCategories;
    }
  } catch (err) {
    console.error('Failed to load categories:', err);
    categories.value = [
      'Science', 'Technology', 'Engineering', 'Mathematics', 'Arts',
      'Literature', 'History', 'Geography', 'Philosophy', 'Psychology',
      'Sociology', 'Economics', 'Business', 'Law', 'Medicine',
      'Health', 'Education', 'Politics', 'Religion', 'Environment'
    ];
  }
};

const handleSearch = function() {
  page.value = 1;
  loadBooks();
};

const goToPage = function(pageNum) {
  if (pageNum >= 1 && pageNum <= totalPages.value) {
    page.value = pageNum;
    loadBooks();
    const params = new URLSearchParams(window.location.search);
    params.set('page', pageNum);
    window.history.pushState({}, '', `${route.path}?${params.toString()}`);
  }
};

const formatTimeAgo = function(updatedAt) {
  if (!updatedAt) return '';

  const updated = new Date(updatedAt);
  const now = new Date();
  const diffInMs = now - updated;
  const mins = Math.floor(diffInMs / 60000);
  const hours = Math.floor(diffInMs / 3600000);
  const days = Math.floor(diffInMs / 86400000);

  if (mins < 60) {
    return `Last updated ${mins} minute${mins === 1 ? '' : 's'} ago`;
  } else if (hours < 24) {
    return `Last updated ${hours} hour${hours === 1 ? '' : 's'} ago`;
  } else {
    return `Last updated ${days} day${days === 1 ? '' : 's'} ago`;
  }
};
</script>

<template>
  <div>
    <nav class="navbar navbar-expand-lg bg-body-tertiary">
      <div class="container-fluid">
        <a class="navbar-brand">Online library</a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse"
          data-bs-target="#navbarSupportedContent" aria-controls="navbarSupportedContent" aria-expanded="false"
          aria-label="Toggle navigation">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="navbarSupportedContent">
          <ul class="navbar-nav me-auto mb-2 mb-lg-0">
            <li class="nav-item"><a class="nav-link" href="/">Home</a></li>
            <li class="nav-item"><a class="nav-link" href="/books">Books</a></li>
            <li class="nav-item"><a class="nav-link" href="/search">Search</a></li>
            <li v-if="currentUser && currentUser.role === 'admin'" class="nav-item">
              <router-link class="nav-link" to="/admin/users">Users</router-link>
            </li>
          </ul>
          <div class="d-flex">
            <template v-if="currentUser">
              <button class="btn btn-primary me-2" @click="handleLogout">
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

    <nav aria-label="breadcrumb" class="d-flex justify-content-between align-items-center p-3">
      <ol class="breadcrumb">
        <li class="breadcrumb-item">
          <a href="#" class="text-decoration-none">Search</a>
        </li>
        <li class="breadcrumb-item active" aria-current="page"></li>
      </ol>
      <div v-if="currentUser && currentUser.role === 'admin'" class="d-grid gap-2 d-md-flex justify-content-md-end my-3">
        <router-link to="/book/add" class="btn btn-primary">Add</router-link>
      </div>
    </nav>

    <div v-if="error" class="alert alert-danger m-3" role="alert">
      <strong>Error:</strong> {{ error }}
    </div>

    <div class="container-fluid">
      <div class="row">
        <div class="col-md-8">
          <div v-if="loading" class="text-center p-4">
            <div class="spinner-border" role="status">
              <span class="visually-hidden">Loading...</span>
            </div>
            <p class="mt-2">Searching books...</p>
          </div>

          <div v-if="!loading">
            <div class="row row-cols-1 row-cols-md-2 g-4">
              <div class="col" v-for="book in books" :key="book._id">
                <div class="card h-100">
                  <router-link :to="`/book/detail/${book._id}`" class="text-decoration-none">
                    <img
                      :src="book.coverImage"
                      class="card-img-top"
                      :alt="book.title"
                      style="height: 200px; object-fit: cover;"
                    >
                  </router-link>
                  <div class="card-body d-flex flex-column">
                    <h5 class="card-title">{{ book.title  }}</h5>
                    <p class="card-text flex-grow-1">{{ book.description  }}</p>

                    <div class="update-time mt-auto">
                      <small v-if="book.updatedAt" class="text-muted">
                        {{ formatTimeAgo(book.updatedAt) }}
                      </small>
                    </div>

                    <div class="d-grid gap-2 d-md-flex justify-content-md-end mt-3">
                      <router-link v-if="currentUser && currentUser.role === 'admin'" :to="`/book/edit/${book._id}`" class="btn btn-outline-primary btn-sm me-2">
                        Edit
                      </router-link>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div v-if="books.length === 0 && !error" class="text-center py-5">
              <p class="text-muted">No result: No books found.</p>
            </div>

            <nav v-if="totalPages > 1" aria-label="Page navigation" class="d-flex mt-4">
              <ul class="pagination">
                <li class="page-item" :class="{ disabled: page === 1 }">
                  <a class="page-link" href="#" @click.prevent="goToPage(page - 1)">
                    Previous
                  </a>
                </li>

                <li
                  v-for="pageNum in displayedPages"
                  :key="pageNum"
                  class="page-item"
                  :class="{ active: pageNum === page }"
                >
                  <a class="page-link" href="#" @click.prevent="goToPage(pageNum)">
                    {{ pageNum }}
                  </a>
                </li>

                <li class="page-item" :class="{ disabled: page === totalPages }">
                  <a class="page-link" href="#" @click.prevent="goToPage(page + 1)">
                    Next
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        <div class="col-md-4">
          <div class="sticky-top" style="top: 20px;">
            <div class="card shadow-sm">
              <div class="card-header">
                <h5 class="card-title text-muted mb-0">
                  <i class="fas fa-search me-2"></i>Search
                </h5>
              </div>
              <div class="card-body">
                <div class="mb-3">
                  <label class="form-label">Keywords</label>
                  <input
                    type="text"
                    class="form-control"
                    placeholder="Search books..."
                    v-model="searchQuery"
                    :disabled="loading"
                  >
                </div>

                <div class="mb-3">
                  <label class="form-label">Category</label>
                  <select class="form-select" v-model="selectedCategory" :disabled="loading">
                    <option value="">Choose...</option>
                    <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
                  </select>
                </div>

                <div class="mb-3">
                  <label class="form-label">Location</label>
                  <select class="form-select" v-model="selectedLocation" :disabled="loading">
                    <option value="">Choose...</option>
                    <option value="Shelf A1">A1</option>
                    <option value="Shelf A2">A2</option>
                    <option value="Shelf A3">A3</option>
                    <option value="Shelf B1">B1</option>
                    <option value="Shelf B2">B2</option>
                    <option value="Shelf B3">B3</option>
                    <option value="Shelf C1">C1</option>
                    <option value="Shelf C2">C2</option>
                    <option value="Shelf C3">C3</option>
                  </select>
                </div>

                <button
                  class="btn btn-primary w-100"
                  @click="handleSearch"
                  :disabled="loading"
                >
                  <span v-if="loading" class="spinner-border spinner-border-sm me-2" role="status"></span>
                  Search
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>