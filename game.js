
const startButton = document.getElementById("start-button");
const game = document.getElementById("game");

startButton.addEventListener("click", function () {
  game.innerHTML = `
    <h1>THE BEGINNING</h1>
    <p>
      You arrive in a town that does not appear on most maps.
    </p>
    <p>
      The streets are quiet. The houses are dark.
      And nobody seems to remember why you came.
    </p>
    <button id="continue-button">CONTINUE</button>
  `;

  document.getElementById("continue-button").addEventListener("click", function () {
    game.innerHTML = `
      <h1>THE TOWN</h1>
      <p>Your story begins here.</p>
    `;
  });
});
