import Footer from "./Footer.jsx";
import Header from "./Header.jsx";

function Layout({ children, user, onAuthenticated, onLogout }) {
  return (
    <>
      <Header user={user} onAuthenticated={onAuthenticated} onLogout={onLogout} />
      <main>{children}</main>
      <Footer />
    </>
  );
}

export default Layout;
