<template>
  <div class="game-container">
    <GameBoard />
  </div>
</template>

<script>
import GameBoard from './components/GameBoard.vue'

export default {
  name: 'App',
  components: {
    GameBoard
  }
}
</script>

<style>
.game-container {
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
}
</style>