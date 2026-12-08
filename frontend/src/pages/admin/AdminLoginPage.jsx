import Footer from '../../components/Footer';
import LoginPage from '../LoginPage';

export default function AdminLoginPage() {
  return (
    <>
      <main className='py-3'><LoginPage admin /></main>
      <Footer />
    </>
  );
}
