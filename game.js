
const game = document.getElementById("game");

function showTitle() {
  game.innerHTML = `
    <h1>THE TOWN THAT FORGOT</h1>
    <p>Some towns keep secrets. This one has forgotten them.</p>
    <button id="start-button">NEW GAME</button>
  `;

  document.getElementById("start-button").onclick = showBeginning;
}

function showBeginning() {
  game.innerHTML = `
    <h1>THE BEGINNING</h1>
    <p>You arrive in a town that does not appear on most maps.</p>
    <p>Your phone has lost its signal.</p>
    <button id="continue-button">CONTINUE</button>
  `;

  document.getElementById("continue-button").onclick = showTown;
}

function showTown() {
  game.innerHTML = `
    <div class="town-scene">

      <div class="clouds"></div>
      <div class="distant-buildings"></div>

      <div class="telephone-wire wire-one"></div>
      <div class="telephone-wire wire-two"></div>

      <div class="telephone-pole pole-one"></div>
      <div class="telephone-pole pole-two"></div>

      <div class="streetlight">
        <div class="streetlight-glow"></div>
      </div>

      <div class="house house-one">
        <div class="roof"></div>
        <div class="house-window"></div>
        <div class="house-window window-two"></div>
        <div class="house-door"></div>
      </div>

      <div class="house house-two">
        <div class="roof"></div>
        <div class="house-window"></div>
        <div class="house-door"></div>
      </div>

      <div class="town-ground"></div>
      <div class="town-road"></div>
      <div class="road-line"></div>

      <div class="fog fog-one"></div>
      <div class="fog fog-two"></div>

      <div class="town-caption">
        WELCOME TO TOWN
      </div>

    </div>
  `;
}

showTitle();
