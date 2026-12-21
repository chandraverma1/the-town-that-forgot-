
const game = document.getElementById("game");

game.innerHTML = `
  <h1>THE TOWN THAT FORGOT</h1>
  <p>Some towns keep secrets. This one has forgotten them.</p>
  <button id="start-button">NEW GAME</button>
`;

document.getElementById("start-button").addEventListener("click", function () {
  game.innerHTML = `
    <h1>THE BEGINNING</h1>
    <p>You arrive in a town that does not appear on most maps.</p>
    <button id="continue-button">CONTINUE</button>
  `;

  document.getElementById("continue-button").addEventListener("click", showTown);
});

function showTown() {
  game.innerHTML = `
    <div class="town-scene">
      <div class="town-ground"></div>
      <div class="town-road"></div>

      <div class="house" style="left: 12%;">
        <div class="house-window"></div>
        <div class="house-door"></div>
      </div>

      <div class="house" style="left: 68%; bottom: 35%; transform: scale(0.85);">
        <div class="house-window"></div>
        <div class="house-door"></div>
      </div>
    </div>
  `;
}
