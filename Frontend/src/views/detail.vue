<script>
import { getCurrentUser, logout } from '../utils/auth.js';
import { authFetch } from '../utils/request.js';

export default {
  data() {
    return {
      book: {
        _id: '',
        title: '',
        coverImage: '',
        description: '',
        isbn: '',
        author: '',
        publisher: '',
        year: '',
        category: '',
        location: '',
        viewCount: 0
      },
      currentUser: null,
      isBorrowed: false,
      currentBorrow: null,
      borrowHistory: [],
      currentPage: 1,
      totalPages: 1,
      pageSize: 3,
      userEmailMap: {},
      loading: false,
      sortField: 'borrowDate',
      sortOrder: 'desc'
    };
  },
  mounted() {
    this.currentUser = getCurrentUser();

    if (!this.currentUser) {
      alert('Please login to view book details.');
      this.$router.push('/books');
      return;
    }

    const bookId = this.$route.params.id;
    this.fetchBookDetails(bookId);
    this.updateViewCount(bookId);
    this.checkBorrowStatus(bookId);

    if (this.currentUser && this.currentUser.role === 'admin') {
      this.fetchBorrowHistory(bookId);
    }
  },
  methods: {
    async fetchBookDetails(id) {
      try {
        const response = await authFetch(`/api/books/${id}`);
        if (!response.ok) {
          if (response.status === 401) {
            this.handleUnauthorized();
            return;
          }
          throw new Error('Book not found');
        }
        const data = await response.json();
        this.book = data;
      } catch (error) {
        console.error('Failed to load book details:', error);
        alert('Failed to load book information');
        this.$router.push('/books');
      }
    },

    async fetchUserEmail(userId) {
      try {
        if (this.userEmailMap[userId]) {
          return this.userEmailMap[userId];
        }

        const response = await authFetch(`/api/users/${userId}`);
        if (response.ok) {
          const userData = await response.json();
          const email = userData.email || 'Unknown email';
          this.userEmailMap[userId] = email;
          return email;
        }
        return 'Unknown email';
      } catch (error) {
        console.error('Error fetching user email:', error);
        return 'Unknown email';
      }
    },

    async fetchBorrowHistory(bookId, page = 1) {
      if (!this.currentUser || this.currentUser.role !== 'admin') return;

      this.loading = true;
      try {
        const response = await authFetch(`/api/books/${bookId}/borrow-history?page=${page}&limit=${this.pageSize}`);
        if (response.ok) {
          const data = await response.json();
          this.borrowHistory = data.history || [];
          this.currentPage = data.currentPage || 1;
          this.totalPages = data.totalPages || 1;

          for (const record of this.borrowHistory) {
            if (record.userId && !record.userEmail) {
              record.userEmail = await this.fetchUserEmail(record.userId);
            }
          }
        }
      } catch (error) {
        console.error('Error fetching borrow history:', error);
        this.borrowHistory = [];
      } finally {
        this.loading = false;
      }
    },

    getUserEmail(record) {
      return record.userEmail || 'Loading...';
    },

    async checkBorrowStatus(bookId) {
      try {
        const response = await authFetch(`/api/books/${bookId}/check-borrow`);
        if (response.ok) {
          const data = await response.json();
          this.isBorrowed = data.isBorrowed;
          this.currentBorrow = data.borrowRecord;
        }
      } catch (error) {
        console.error('Error checking borrow status:', error);
        this.isBorrowed = false;
      }
    },

    async updateViewCount(bookId) {
      try {
        const response = await authFetch(`/api/books/${bookId}/view`, {
          method: 'PUT'
        });
        if (response.ok) {
          console.log('View count updated successfully');
        }
      } catch (error) {
        console.error('Error updating view count:', error);
      }
    },

    changePage(page) {
      if (page >= 1 && page <= this.totalPages) {
        this.currentPage = page;
        this.fetchBorrowHistory(this.book._id, page);
      }
    },

    onSort(field, order) {
      this.sortField = field;
      this.sortOrder = order;
      this.sortBorrowHistory();
    },

    sortBorrowHistory() {
      this.borrowHistory.sort((a, b) => {
        let aValue = a[this.sortField];
        let bValue = b[this.sortField];

        if (this.sortField.includes('Date')) {
          aValue = new Date(aValue || 0);
          bValue = new Date(bValue || 0);
        }

        if (typeof aValue === 'string') {
          aValue = aValue.toLowerCase();
          bValue = bValue.toLowerCase();
        }

        if (aValue < bValue) {
          return this.sortOrder === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return this.sortOrder === 'asc' ? 1 : -1;
        }
        return 0;
      });
    },

    async handleBorrow() {
      if (!this.currentUser) {
        alert('Please login to borrow a book.');
        this.$router.push('/login');
        return;
      }
      try {
        const response = await authFetch(`/api/books/${this.book._id}/borrow`, { method: 'POST' });
        if (!response.ok) {
          if (response.status === 401) { this.handleUnauthorized(); return; }
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to borrow book');
        }
        alert('Book borrowed successfully!');
        this.isBorrowed = true;
        await this.checkBorrowStatus(this.book._id);
        if (this.currentUser && this.currentUser.role === 'admin') {
          this.fetchBorrowHistory(this.book._id);
        }
      } catch (error) {
        console.error('Borrow error:', error);
        alert(error.message);
      }
    },

    async handleReturn() {
      if (!this.currentUser) {
        alert('Please login to return a book.');
        this.$router.push('/login');
        return;
      }
      try {
        const response = await authFetch(`/api/books/${this.book._id}/return`, {
          method: 'POST'
        });
        if (!response.ok) {
          if (response.status === 401) { this.handleUnauthorized(); return; }
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to return book');
        }
        alert('Book returned successfully!');
        this.isBorrowed = false;
        this.currentBorrow = null;
        if (this.currentUser && this.currentUser.role === 'admin') {
          this.fetchBorrowHistory(this.book._id);
        }
      } catch (error) {
        console.error('Return error:', error);
        alert(error.message);
      }
    },

    handleUnauthorized() {
      alert('Your session has expired. Please login again.');
      logout();
      this.$router.push('/login');
    },

    viewLogin() {
      this.$router.push('/login');
    },

    logout() {
      logout();
      this.currentUser = null;
      this.$router.push('/');
    },

    formatDate(dateString) {
      if (!dateString) return '';
      const date = new Date(dateString);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}/${month}/${day}`;
    }
  },
  computed: {
    userDisplayName() {
      if (!this.currentUser) return '';
      if (this.currentUser.firstName && this.currentUser.lastName) {
        return `${this.currentUser.firstName} ${this.currentUser.lastName}`;
      }
      return this.currentUser.email || 'User';
    },

    displayedPages() {
      const pages = [];
      const maxVisiblePages = 5;
      let startPage = Math.max(1, this.currentPage - Math.floor(maxVisiblePages / 2));
      let endPage = Math.min(this.totalPages, startPage + maxVisiblePages - 1);

      if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
      }

      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }
      return pages;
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

    <nav aria-label="breadcrumb" class="d-flex justify-content-between align-items-center p-3">
      <ol class="breadcrumb">
        <li class="breadcrumb-item"><a href="/books" class="text-decoration-none">Book</a></li>
        <li class="breadcrumb-item active" aria-current="page">{{ book.title }}</li>
      </ol>
    </nav>

    <div class="container-fluid mt-4">
      <div class="row">
        <!-- left -->
        <div class="col-md-6">
          <div class="card position-relative">
            <img
              :src="book.coverImage"
              class="card-img-top"
              :alt="book.title"
              style="height: 350px; object-fit: cover;"
            >
            <div class="card-body">
              <h5 class="card-title">
                {{ book.title }}
              </h5>
              <p class="card-text">
                {{ book.description }}
              </p>
            </div>

            <ul class="list-group list-group-flush">
              <li class="list-group-item">ISBN: {{ book.isbn }}</li>
              <li class="list-group-item">Author: {{ book.author }}</li>
              <li class="list-group-item">Publisher: {{ book.publisher }}</li>
              <li class="list-group-item">Year: {{ book.year }}</li>
              <li class="list-group-item">Category: {{ book.category }}</li>
              <li class="list-group-item">Location: {{ book.location }}</li>
            </ul>

            <div class="card-footer d-flex justify-content-between">
              <button
                v-if="currentUser && currentUser.role !== 'admin' && !isBorrowed"
                class="btn btn-primary"
                @click="handleBorrow"
              >
                Borrow
              </button>
              <div v-else></div>

              <button
                v-if="currentUser && currentUser.role !== 'admin' && isBorrowed"
                class="btn btn-success"
                @click="handleReturn"
              >
                Return
              </button>
              <div v-else></div>
            </div>
          </div>
        </div>

        <!-- borrow history -->
        <div v-if="currentUser && currentUser.role === 'admin'" class="col-md-6">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title mb-0">Borrow history</h3>
            </div>
            <div class="card-body p-0">
              <!-- Oruga Table -->
              <o-table
                :data="borrowHistory"
                :loading="loading"
                backend-sorting
                :default-sort="[sortField, sortOrder]"
                @sort="onSort"
                hoverable>

                <o-table-column
                  v-slot="{ row }"
                  field="userEmail"
                  label="Email"
                  sortable>
                  {{ getUserEmail(row) }}
                </o-table-column>

                <o-table-column
                  v-slot="{ row }"
                  field="borrowDate"
                  label="Borrow Date"
                  sortable>
                  {{ formatDate(row.borrowDate) }}
                </o-table-column>

                <o-table-column
                  v-slot="{ row }"
                  field="returnDate"
                  label="Return Date"
                  sortable>
                  {{ row.returnDate ? formatDate(row.returnDate) : 'Not returned' }}
                </o-table-column>
              </o-table>

              <div v-if="borrowHistory.length === 0 && !loading" class="text-center py-4">
                <p class="text-muted">No borrow history found</p>
              </div>
            </div>

            <div class="card-footer" v-if="totalPages > 0">
              <nav aria-label="Borrow history pagination">
                <ul class="pagination justify-content-center mb-0">
                  <li class="page-item" :class="{ disabled: currentPage === 1 }">
                    <a class="page-link" href="#" @click.prevent="changePage(currentPage - 1)">Previous</a>
                  </li>

                  <li
                    class="page-item"
                    v-for="pageNum in displayedPages"
                    :key="pageNum"
                    :class="{ active: pageNum === currentPage }"
                  >
                    <a class="page-link" href="#" @click.prevent="changePage(pageNum)">{{ pageNum }}</a>
                  </li>

                  <li class="page-item" :class="{ disabled: currentPage === totalPages }">
                    <a class="page-link" href="#" @click.prevent="changePage(currentPage + 1)">Next</a>
                  </li>
                </ul>
              </nav>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>