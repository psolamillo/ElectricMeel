import logo from "../../assets/electricmeel-logo.png";
import "./Header.css";

import Signup from "../modal/Signup.jsx";

function Header({ onAuthenticated }) {
  return (
    <header className="site-header">
      <div className="brand">
        <img src={logo} alt="ElectricMeel logo" width="75" height="75" />
        <h1>ElectricMeel</h1>
      </div>
      <nav aria-label="Account" className="account-button">
        <Signup onAuthenticated={onAuthenticated} />
      </nav>
    </header>
  );
}

export default Header;
