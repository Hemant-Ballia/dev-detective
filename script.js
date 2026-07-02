const singleModeBtn = document.getElementById("singleModeBtn");
const battleModeBtn = document.getElementById("battleModeBtn");

const singleSearch = document.getElementById("singleSearch");
const battleSearch = document.getElementById("battleSearch");

const searchForm = document.getElementById("searchForm");
const usernameInput = document.getElementById("usernameInput");
const statusMessage = document.getElementById("statusMessage");
const profileResult = document.getElementById("profileResult");
const repoResult = document.getElementById("repoResult");

const battleForm = document.getElementById("battleForm");
const firstUserInput = document.getElementById("firstUserInput");
const secondUserInput = document.getElementById("secondUserInput");
const battleMessage = document.getElementById("battleMessage");
const battleResult = document.getElementById("battleResult");

const API_URL = "https://api.github.com/users";

singleModeBtn.addEventListener("click", () => {
  singleModeBtn.classList.add("active");
  battleModeBtn.classList.remove("active");

  singleSearch.classList.add("active");
  battleSearch.classList.remove("active");
});

battleModeBtn.addEventListener("click", () => {
  battleModeBtn.classList.add("active");
  singleModeBtn.classList.remove("active");

  battleSearch.classList.add("active");
  singleSearch.classList.remove("active");
});

function formatDate(dateValue) {
  const date = new Date(dateValue);

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function showLoading(box, text) {
  box.className = "message-box show";
  box.innerHTML = `
    <div class="loading">
      <span class="spinner"></span>
      <span>${text}</span>
    </div>
  `;
}

function showError(box, text) {
  box.className = "message-box show error";
  box.textContent = text;
}

function hideMessage(box) {
  box.className = "message-box";
  box.textContent = "";
}

function getWebsiteUrl(url) {
  if (!url) return "";

  const trimmedUrl = url.trim();

  if (trimmedUrl.startsWith("http://") || trimmedUrl.startsWith("https://")) {
    return trimmedUrl;
  }

  return `https://${trimmedUrl}`;
}

async function fetchGithubUser(username) {
  const userResponse = await fetch(`${API_URL}/${username}`);

  if (userResponse.status === 404) {
    throw new Error("User Not Found");
  }

  if (userResponse.status === 403) {
    throw new Error("GitHub API rate limit exceeded. Please try again later.");
  }

  if (!userResponse.ok) {
    throw new Error("Something went wrong while fetching the profile.");
  }

  const user = await userResponse.json();

  const repoResponse = await fetch(`${user.repos_url}?sort=updated&per_page=100`);

  if (!repoResponse.ok) {
    throw new Error("Profile loaded, but repositories could not be fetched.");
  }

  const repos = await repoResponse.json();

  const totalStars = repos.reduce((total, repo) => {
    return total + repo.stargazers_count;
  }, 0);

  return {
    user,
    repos,
    totalStars,
  };
}

function createProfileCard(data, resultType = "") {
  const { user, totalStars } = data;
  const websiteUrl = getWebsiteUrl(user.blog);

  let resultTag = "";

  if (resultType === "winner") {
    resultTag = `<span class="result-tag winner">Winner</span>`;
  }

  if (resultType === "loser") {
    resultTag = `<span class="result-tag loser">Loser</span>`;
  }

  let websiteHtml = `<span>No portfolio added</span>`;

  if (websiteUrl) {
    websiteHtml = `
      <a href="${websiteUrl}" target="_blank" rel="noopener noreferrer">
        ${user.blog}
      </a>
    `;
  }

  return `
    <article class="profile-card ${resultType}">
      ${resultTag}

      <div class="profile-content">
        <div class="profile-top">
          <img class="avatar" src="${user.avatar_url}" alt="${user.login}" />

          <div class="profile-info">
            <h2 class="profile-name">${user.name || user.login}</h2>

            <a class="username" href="${user.html_url}" target="_blank" rel="noopener noreferrer">
              @${user.login}
            </a>

            <p class="bio">${user.bio || "No bio available."}</p>

            <div class="profile-meta">
              <span>Joined ${formatDate(user.created_at)}</span>
              ${websiteHtml}
            </div>
          </div>
        </div>

        <div class="profile-stats">
          <div class="stat">
            <strong>${user.public_repos}</strong>
            <span>Repos</span>
          </div>

          <div class="stat">
            <strong>${user.followers}</strong>
            <span>Followers</span>
          </div>

          <div class="stat">
            <strong>${totalStars}</strong>
            <span>Total Stars</span>
          </div>
        </div>
      </div>
    </article>
  `;
}

function createRepoList(repos) {
  const latestRepos = [...repos]
    .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
    .slice(0, 5);

  if (latestRepos.length === 0) {
    return `
      <section class="repo-box">
        <h3 class="repo-title">Latest Repositories</h3>
        <p class="empty-text">No public repositories found.</p>
      </section>
    `;
  }

  const repoItems = latestRepos
    .map((repo) => {
      return `
        <li class="repo-item">
          <a class="repo-link" href="${repo.html_url}" target="_blank" rel="noopener noreferrer">
            <p class="repo-name">${repo.name}</p>

            <div class="repo-meta">
              <span>${repo.stargazers_count} stars</span>
              <span>Updated ${formatDate(repo.updated_at)}</span>
            </div>
          </a>
        </li>
      `;
    })
    .join("");

  return `
    <section class="repo-box">
      <h3 class="repo-title">Latest Repositories</h3>
      <ul class="repo-list">
        ${repoItems}
      </ul>
    </section>
  `;
}

searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = usernameInput.value.trim();

  if (!username) return;

  profileResult.innerHTML = "";
  repoResult.innerHTML = "";
  showLoading(statusMessage, "Loading profile...");

  try {
    const data = await fetchGithubUser(username);

    hideMessage(statusMessage);

    profileResult.innerHTML = createProfileCard(data);
    repoResult.innerHTML = createRepoList(data.repos);
  } catch (error) {
    profileResult.innerHTML = "";
    repoResult.innerHTML = "";
    showError(statusMessage, error.message);
  }
});

battleForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const firstUsername = firstUserInput.value.trim();
  const secondUsername = secondUserInput.value.trim();

  if (!firstUsername || !secondUsername) return;

  battleResult.innerHTML = "";
  showLoading(battleMessage, "Comparing users...");

  try {
    const [firstUserData, secondUserData] = await Promise.all([
      fetchGithubUser(firstUsername),
      fetchGithubUser(secondUsername),
    ]);

    hideMessage(battleMessage);

    let firstResult = "";
    let secondResult = "";

    if (firstUserData.totalStars > secondUserData.totalStars) {
      firstResult = "winner";
      secondResult = "loser";
    } else if (secondUserData.totalStars > firstUserData.totalStars) {
      firstResult = "loser";
      secondResult = "winner";
    } else {
      battleMessage.className = "message-box show";
      battleMessage.textContent = "Both users have the same total stars.";
    }

    battleResult.innerHTML = `
      ${createProfileCard(firstUserData, firstResult)}
      ${createProfileCard(secondUserData, secondResult)}
    `;
  } catch (error) {
    battleResult.innerHTML = "";
    showError(battleMessage, error.message);
  }
});