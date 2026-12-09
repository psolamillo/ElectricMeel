import logo from "../../assets/electricmeel-logo.png";
import "./Header.css";

import Signup from "../modal/Signup.jsx";

function Header({ user, onAuthenticated, onLogout }) {
  let accountContent = null;
  if (user) {
    accountContent = (
      <>
        <span className="account-button__greeting">Hello {user.name}</span>
        <button type="button" className="signup-trigger" onClick={onLogout}>
          Log out
        </button>
      </>
    );
  } else if (user === null) {
    accountContent = <Signup onAuthenticated={onAuthenticated} />;
  }

  return (
    <header className="site-header">
      <div className="brand">
        <img src={logo} alt="ElectricMeel logo" width="75" height="75" />
        <h1>ElectricMeel</h1>
      </div>
      <nav aria-label="Account" className="account-button">
        {accountContent}
      </nav>
    </header>
  );
}

export default Header;
