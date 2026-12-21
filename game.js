
const game = document.getElementById("game");

document.getElementById("start-button").onclick = function () {
  game.innerHTML = `
    <h1>THE BEGINNING</h1>
    <p>We have successfully started the game.</p>
    <button id="continue-button">CONTINUE</button>
  `;

  document.getElementById("continue-button").onclick = function () {
    game.innerHTML = `
      <div class="town-scene">
        <div class="town-ground"></div>
        <div class="town-road"></div>

        <div class="house" style="left: 12%;">
          <div class="house-window"></div>
          <div class="house-door"></div>
        </div>

        <div class="house" style="left: 68%;">
          <div class="house-window"></div>
          <div class="house-door"></div>
        </div>

        <h1 style="position:relative; z-index:2;">
          WELCOME TO TOWN
        </h1>
      </div>
    `;
  };
};
