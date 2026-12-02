<script setup>
  import { RouterLink,RouterView } from 'vue-router';
</script>

<template>
  <router-view />
</template>

mounted() {
  console.log('🎯 AddBook 組件已掛載');
  console.log('📋 當前路由:', this.$route);
  console.log('🛣️ 路由器對象:', this.$router);
},

created() {
  console.log('🆕 AddBook 組件已創建');
}

<style scoped></style>
