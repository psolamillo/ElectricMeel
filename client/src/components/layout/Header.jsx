import logo from "../../assets/electricmeel-logo.png";
import "./Header.css";

import { Link } from "react-router-dom";
import Signup from "../modal/Signup.jsx";

function Header() {
  return (
    <header className="site-header">
      <div className="brand">
        <img src={logo} alt="ElectricMeel logo" width="75" height="75" />
        <h1>ElectricMeel</h1>
      </div>
      <nav aria-label="Account" className="account-button">
        <Link to="/login">Log in</Link>
        <Signup />
      </nav>
    </header>
  );
}

export default Header;
