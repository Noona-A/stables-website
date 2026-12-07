document.querySelector("[data-git]").addEventListener("submit", function (e) {
  e.preventDefault();
  var f = new FormData(this), g = function (k) { return (f.get(k) || "").toString().trim(); };
  var body = ["Name: " + g("first") + " " + g("last"), "Email: " + g("email"), "Phone: " + g("phone"), "Guests: " + g("guests"), "Wedding date: " + g("date"), "", g("message")].join("\n");
  location.href = "mailto:mark@stablesweddingfarm.co.uk?subject=" + encodeURIComponent("Website enquiry from " + g("first") + " " + g("last")) + "&body=" + encodeURIComponent(body);
  this.querySelector(".git-status").textContent = "Your email app should now open with your message ready to send.";
});
