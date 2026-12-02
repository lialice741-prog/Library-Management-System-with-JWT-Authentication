<script>
import { getCurrentUser, logout } from '../utils/auth.js';
import { authFetch } from '../utils/request.js';

export default {
  name: 'AddBook',
  data() {
    return {
      book: {
        title: '',
        location: '',
        description: '',
        isbn: '',
        author: '',
        year: new Date().getFullYear(),
        coverImage: '',
        publisher: '',
        category: '',
        isHighlighted: false,
        available: true
      },
      loading: false,
      errorMessage: '',
      successMessage: '',
      currentUser: null
    }
  },
  created() {
    this.currentUser = getCurrentUser();
    if (!this.currentUser || this.currentUser.role !== 'admin') {
      alert('Access denied. Only admins can add books.');
      this.$router.push('/books');
    }
  },
  methods: {
    async submitBook() {
      this.errorMessage = '';
      this.successMessage = '';

      if (!this.validateForm()) {
        return;
      }

      this.loading = true;

      try {
        const response = await authFetch('/api/books', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(this.book)
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to add book');
        }

        alert('Book added successfully');
        this.$router.push('/books');

      } catch (error) {
        console.error('Cannot adding book:', error);
        this.errorMessage = error.message || 'Failed to add book.';
      } finally {
        this.loading = false;
      }
    },

    validateForm() {
      const requiredFields = [
        'title', 'location', 'description', 'isbn',
        'author', 'year', 'coverImage', 'publisher', 'category'
      ];

      for (const field of requiredFields) {
        if (!this.book[field] || this.book[field].toString().trim() === '') {
          this.errorMessage = `Please fill in the ${field} field.`;
          return false;
        }
      }

      const isbnRegex = /^[0-9]{9}-[0-9]{1}$/;
      if (!isbnRegex.test(this.book.isbn)) {
        this.errorMessage = 'ISBN must be in the format: 123456789-0';
        return false;
      }

      if (this.book.year < 1700 || this.book.year > 2025) {
        this.errorMessage = 'Year must be between 1700 and 2025';
        return false;
      }

      try {
        new URL(this.book.coverImage);
      } catch (error) {
        this.errorMessage = 'Please enter a valid cover image URL';
        return false;
      }

      return true;
    },

    handleLogout() {
      logout();
      this.$router.push('/');
    },

    viewLogin() {
      this.$router.push('/login');
    }
  },
  computed: {
    userDisplayName() {
      if (!this.currentUser) return '';
      if (this.currentUser.firstName && this.currentUser.lastName) {
        return `${this.currentUser.firstName} ${this.currentUser.lastName}`;
      }
      return this.currentUser.email || 'User';
    }
  },
  watch: {
    'book.isbn'(newIsbn) {
      if (newIsbn) {
        const isbnRegex = /^[0-9]{9}-[0-9]{1}$/;
        if (!isbnRegex.test(newIsbn)) {
          this.errorMessage = 'ISBN must be in the format: 123456789-0';
        } else {
          this.errorMessage = '';
        }
      }
    }
  }
}
</script>

<template>
  <div>
    <nav class="navbar navbar-expand-lg bg-body-tertiary">
      <div class="container-fluid">
        <a class="navbar-brand">Online library</a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarSupportedContent"
          aria-controls="navbarSupportedContent" aria-expanded="false" aria-label="Toggle navigation">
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
          <a href="/books" class="text-decoration-none">Book</a>
        </li>
        <li class="breadcrumb-item active" aria-current="page">Add</li>
      </ol>
    </nav>

    <form class="container" @submit.prevent="submitBook">
      <div class="row mb-3">
        <div class="col-lg-6">
          <label for="title" class="form-label">Title</label>
          <input
            type="text"
            class="form-control"
            v-model="book.title"
            id="title"
            required
          >
        </div>

        <div class="col-lg-6">
          <label for="location" class="form-label">Location</label>
          <select
            class="form-select"
            v-model="book.location"
            id="location"
            required
          >
            <option value="" selected disabled>Select location</option>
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
      </div>

      <div class="row mb-3">
        <div class="col-12">
          <label for="description" class="form-label">Description</label>
          <textarea
            class="form-control"
            v-model="book.description"
            id="description"
            rows="8"
            required
          ></textarea>
        </div>
      </div>

      <div class="row mb-3">
        <div class="col-lg-4">
          <label for="isbn" class="form-label">ISBN</label>
          <input
            type="text"
            class="form-control"
            v-model="book.isbn"
            id="isbn"
            pattern="[0-9]{9}-[0-9]{1}"
            placeholder="123456789-0"
            required
          >
        </div>

        <div class="col-lg-4">
          <label for="author" class="form-label">Author</label>
          <input
            type="text"
            class="form-control"
            v-model="book.author"
            id="author"
            required
          >
        </div>

        <div class="col-lg-4">
          <label for="year" class="form-label">Year</label>
          <input
            type="number"
            class="form-control"
            v-model="book.year"
            id="year"
            min="1700"
            max="2025"
            required
          >
        </div>
      </div>

      <div class="row mb-3">
        <div class="col-lg-4">
          <label for="coverImage" class="form-label">Cover Image URL</label>
          <input
            type="url"
            class="form-control"
            v-model="book.coverImage"
            id="coverImage"
            required
          >
        </div>

        <div class="col-lg-4">
          <label for="publisher" class="form-label">Publisher</label>
          <input
            type="text"
            class="form-control"
            v-model="book.publisher"
            id="publisher"
            required
          >
        </div>

        <div class="col-lg-4">
          <label for="category" class="form-label">Category</label>
          <select
            class="form-select"
            v-model="book.category"
            id="category"
            required
          >
            <option value="" disabled>Select category</option>
            <option value="Science">Science</option>
            <option value="Technology">Technology</option>
            <option value="Engineering">Engineering</option>
            <option value="Mathematics">Mathematics</option>
            <option value="Arts">Arts</option>
            <option value="Literature">Literature</option>
            <option value="History">History</option>
            <option value="Geography">Geography</option>
            <option value="Philosophy">Philosophy</option>
            <option value="Psychology">Psychology</option>
            <option value="Sociology">Sociology</option>
            <option value="Economics">Economics</option>
            <option value="Business">Business</option>
            <option value="Law">Law</option>
            <option value="Medicine">Medicine</option>
            <option value="Health">Health</option>
            <option value="Education">Education</option>
            <option value="Politics">Politics</option>
            <option value="Religion">Religion</option>
            <option value="Environment">Environment</option>
          </select>
        </div>
      </div>

      <div class="row mb-3">
        <div class="col-sm-10">
          <div class="form-check">
            <input
              class="form-check-input"
              type="checkbox"
              v-model="book.isHighlighted"
              id="isHighlighted"
            >
            <label class="form-check-label" for="isHighlighted">
              Highlighted
            </label>
          </div>
        </div>
      </div>

      <div v-if="errorMessage" class="alert alert-danger" role="alert">
        {{ errorMessage }}
      </div>

      <div v-if="successMessage" class="alert alert-success" role="alert">
        {{ successMessage }}
      </div>

      <div class="d-flex mt-3">
        <button
          type="submit"
          class="btn btn-primary"
          :disabled="loading"
        >
          <span v-if="loading" class="spinner-border spinner-border-sm me-2" role="status"></span>
          {{ loading ? 'Saving...' : 'Save' }}
        </button>
      </div>
    </form>
  </div>
</template>