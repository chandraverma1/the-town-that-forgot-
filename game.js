
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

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

      <!-- LEFT HOUSE -->
      <div class="house house-one">
        <div class="chimney"></div>
        <div class="roof"></div>
        <div class="roof-detail"></div>
        <div class="gutter"></div>

        <div class="brickwork brick-one"></div>
        <div class="brickwork brick-two"></div>
        <div class="brickwork brick-three"></div>

        <div class="house-window">
          <div class="window-cross"></div>
        </div>

        <div class="house-window window-two boarded">
          <div class="board board-one"></div>
          <div class="board board-two"></div>
        </div>

        <div class="house-door">
          <div class="door-handle"></div>
        </div>

        <div class="house-number">17</div>
      </div>

      <!-- RIGHT HOUSE -->
      <div class="house house-two">
        <div class="chimney"></div>
        <div class="roof"></div>
        <div class="roof-detail"></div>
        <div class="gutter"></div>

        <div class="brickwork brick-one"></div>
        <div class="brickwork brick-two"></div>

        <div class="house-window">
          <div class="window-cross"></div>
        </div>

        <div class="house-door">
          <div class="door-handle"></div>
        </div>

        <div class="house-number">19</div>
      </div>

      <!-- STREET DETAILS -->
      <div class="town-ground"></div>
      <div class="town-road"></div>
      <div class="road-line"></div>

      <div class="sidewalk sidewalk-one"></div>
      <div class="sidewalk sidewalk-two"></div>
      
      <div class="manhole"></div>
      
      <div class="street-crack crack-one"></div>
      <div class="street-crack crack-two"></div>
      
      <div class="litter litter-paper"></div>
      <div class="litter litter-bottle"></div>
      <div class="litter litter-can"></div>

<div class="wet-patch wet-one"></div>
<div class="wet-patch wet-two"></div>


      <!-- SMALL STORY DETAILS -->
      <div class="street-sign">MAIN STREET</div>
      <div class="missing-poster">
        <span>MISSING</span>
        <span>HAVE YOU SEEN HIM?</span>
      </div>
      <div class="newspaper">THE DAILY NEWS</div>

      <div class="fog fog-one"></div>
      <div class="fog fog-two"></div>

      <div class="town-caption">WELCOME TO TOWN</div>

    </div>
  `;
}

showTitle();
