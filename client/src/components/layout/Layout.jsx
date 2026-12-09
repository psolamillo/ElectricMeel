import Footer from "./Footer.jsx";
import Header from "./Header.jsx";

function Layout({ children, onAuthenticated }) {
  return (
    <>
      <Header onAuthenticated={onAuthenticated} />
      <main>{children}</main>
      <Footer />
    </>
  );
}

export default Layout;
