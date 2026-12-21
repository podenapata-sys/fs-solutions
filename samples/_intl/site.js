/* Script for international clinic proposal mockups.
 *
 * Only two jobs: the footer year, and an inert booking form that says plainly that
 * nothing was sent. The page reads in full with this file blocked.
 */
(function () {
  "use strict";
  function init() {
    var yr = document.getElementById("yr");
    if (yr) yr.textContent = new Date().getFullYear();
    var forms = document.querySelectorAll("form[data-demo]");
    for (var k = 0; k < forms.length; k++) {
      forms[k].addEventListener("submit", function (e) {
        e.preventDefault();
        var note = this.querySelector(".form-result");
        if (note) {
          note.textContent = "This is a proposal mockup, so nothing was sent or stored. " +
            "On the finished site this request would reach the clinic by email and in a dashboard, " +
            "and the patient would get an instant confirmation.";
          note.hidden = false;
        }
      });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
