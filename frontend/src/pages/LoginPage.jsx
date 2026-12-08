import { useState } from 'react';
import { Button, Form } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';
import FormContainer from '../components/FormContainer';
import Message from '../components/Message';
import { setCredentials } from '../slices/authSlice';
import { useLoginMutation } from '../slices/usersApiSlice';

export default function LoginPage({ admin = false }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [login, { isLoading }] = useLoginMutation();
  const user = useSelector(state => state.auth.userInfo);
  const dispatch = useDispatch();
  const location = useLocation();

  if (user && (!admin || user.isAdmin)) {
    const returnTo = location.state?.returnTo;
    const safeReturn = typeof returnTo === 'string' && returnTo.startsWith('/') && !returnTo.startsWith('//');
    return <Navigate to={admin ? '/admin/order-list' : safeReturn ? returnTo : '/'} replace />;
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    try {
      const result = await login({ email, password, remember }).unwrap();
      if (admin && !result.isAdmin) {
        setError('This account does not have administrator access.');
        return;
      }
      dispatch(setCredentials(result));
    } catch (failure) {
      setError(failure?.data?.message || 'Sign-in failed. Please try again.');
    }
  }

  return (
    <FormContainer>
      <h1>{admin ? 'Admin sign in' : 'Sign in'}</h1>
      {error && <Message variant='danger'>{error}</Message>}
      <Form onSubmit={submit}>
        <Form.Group className='mb-3' controlId='sign-in-email'>
          <Form.Label>Email address</Form.Label>
          <Form.Control type='email' autoComplete='username' value={email} onChange={e => setEmail(e.target.value)} required />
        </Form.Group>
        <Form.Group className='mb-3' controlId='sign-in-password'>
          <Form.Label>Password</Form.Label>
          <Form.Control type={showPassword ? 'text' : 'password'} autoComplete='current-password' value={password} onChange={e => setPassword(e.target.value)} required />
        </Form.Group>
        <Form.Check id='show-password' className='mb-2' label='Show password'
          checked={showPassword} onChange={e => setShowPassword(e.target.checked)} />
        <Form.Check id='remember-user' className='mb-3' label='Keep me signed in'
          checked={remember} onChange={e => setRemember(e.target.checked)} />
        <Button type='submit' disabled={isLoading}>Sign in</Button>
      </Form>
    </FormContainer>
  );
}
