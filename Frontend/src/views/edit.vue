<script>
import { getCurrentUser, logout } from '../utils/auth.js';
import { authFetch } from '../utils/request.js';

export default {
  data() {
    return {
      book: {
        _id: '',
        title: '',
        location: '',
        description: '',
        isbn: '',
        author: '',
        year: '',
        coverImage: '',
        publisher: '',
        category: '',
        isHighlighted: false
      },
      currentUser: null
    };
  },
  created() {
    const user = getCurrentUser();
    if (!user || user.role !== 'admin') {
      alert('Access denied. Only admins can edit books.');
      this.$router.push('/books');
    } else {
      this.currentUser = user;
    }
  },
  mounted() {
    if (this.currentUser) {
      const bookId = this.$route.params.id;
      this.fetchBookDetails(bookId);
    }
  },
  methods: {
    async fetchBookDetails(id) {
      try {
        const response = await authFetch(`/api/books/${id}`);
        if (!response.ok) throw new Error('Book not found');
        const data = await response.json();
        this.book = data;
      } catch (error) {
        console.error('Failed to load book:', error);
        alert('Failed to load book details');
        this.$router.push('/books');
      }
    },
    async handleSubmit() {
      try {
        const response = await authFetch(`/api/books/${this.book._id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(this.book)
        });
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Update failed');
        }
        alert('Book updated successfully');
        this.$router.push('/books');
      } catch (error) {
        console.error('Update error:', error);
        alert(error.message);
      }
    },
    async handleDelete() {
      if (confirm('Are you sure you want to delete this book?')) {
        try {
          const response = await authFetch(`/api/books/${this.book._id}`, {
            method: 'DELETE'
          });
          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Delete failed');
          }
          alert('Book deleted successfully');
          this.$router.push('/books');
        } catch (error) {
          console.error('Delete error:', error);
          alert(error.message);
        }
      }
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
  }
};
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
        <li class="breadcrumb-item"><a href="/books" class="text-decoration-none">Book</a></li>
        <li class="breadcrumb-item active" aria-current="page">Edit</li>
      </ol>
    </nav>

    <form class="container" @submit.prevent="handleSubmit">
      <div class="row mb-3">
        <div class="col-lg-6">
          <label for="inputEmail3" class="col-form-label">Title</label>
          <input
            type="text"
            class="form-control"
            name="title"
            id="inputEmail3"
            v-model="book.title"
            required
          >
        </div>

        <div class="col-lg-6">
          <label for="location" class="col-6 col-sm-2 col-form-label">Location</label>
          <select
            class="form-select"
            aria-label="Default select example"
            name="location"
            id="location"
            v-model="book.location"
          >
            <option value="">Select location</option>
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
          <label for="inputDescription" class="form-label">Description</label>
          <textarea
            class="form-control"
            name="description"
            id="inputDescription"
            rows="8"
            v-model="book.description"
            required
          ></textarea>
        </div>
      </div>

      <div class="row mb-3">
        <div class="col-lg-4">
          <label for="inputIsbn3" class="col-form-label">ISBN</label>
          <input
            type="tel"
            class="form-control"
            pattern="[0-9]{9}-[0-9]{1}"
            name="isbn"
            id="inputIsbn3"
            v-model="book.isbn"
            required
          >
        </div>

        <div class="col-lg-4">
          <label for="inputAuthor3" class="col-form-label">Author</label>
          <input
            type="text"
            class="form-control "
            name="author"
            id="inputAuthor3"
            v-model="book.author"
            required
          >
        </div>

        <div class="col-lg-4">
          <label for="inputYear3" class="col-form-label">Year</label>
          <input
            type="number"
            min="1700"
            max="2025"
            class="form-control"
            name="year"
            id="inputYear3"
            v-model="book.year"
            required
          >
        </div>
      </div>

      <div class="row mb-3">
        <div class="col-lg-4">
          <label for="inputImage3" class="col-form-label">Cover Image URL</label>
          <input
            type="url"
            class="form-control"
            name="coverImage"
            id="inputImage3"
            v-model="book.coverImage"
            required
          >
        </div>

        <div class="col-lg-4">
          <label for="inputPublisher3" class="col-form-label">Publisher</label>
          <input
            type="text"
            class="form-control "
            name="publisher"
            id="inputPublisher3"
            v-model="book.publisher"
            required
          >
        </div>

        <div class="col-lg-4">
          <label for="category" class="col-form-label">Category</label>
          <select
            class="form-select"
            aria-label="Default select example"
            name="category"
            id="category"
            v-model="book.category"
          >
            <option value=""></option>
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
              id="gridCheck1"
              name="isHighlighted"
              v-model="book.isHighlighted"
            >
            <label class="form-check-label" for="gridCheck1">
              Highlighted
            </label>
          </div>
        </div>
      </div>

      <div class="d-flex justify-content-between mt-3">
        <button type="submit" class="btn btn-primary">Save</button>
        <button
          type="button"
          class="btn btn-danger"
          @click="handleDelete"
        >
          Delete
        </button>
      </div>
    </form>
  </div>
</template>