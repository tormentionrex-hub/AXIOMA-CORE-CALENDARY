import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { login } from '../services/auth'
import { toast } from 'sonner'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    const { error } = await login(email, password)
    if (error) {
      toast.error(error.message)
    } else {
      navigate('/boards')
    }
    setLoading(false)
  }

  const styles = {
    container: {
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      backgroundColor: '#08080f',
      padding: '20px',
      fontFamily: 'Inter, sans-serif'
    },
    title: {
      color: '#fff',
      fontSize: '32px',
      fontWeight: 'bold',
      marginBottom: '8px'
    },
    decorator: {
      width: '60px',
      height: '3px',
      backgroundColor: '#7C3AED',
      marginBottom: '32px'
    },
    card: {
      backgroundColor: '#12121f',
      border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: '16px',
      padding: '40px',
      width: '100%',
      maxWidth: '400px'
    },
    formGroup: {
      marginBottom: '16px'
    },
    label: {
      display: 'block',
      color: '#f0f0f8',
      marginBottom: '8px',
      fontSize: '14px',
      fontWeight: '500'
    },
    input: {
      backgroundColor: '#0d0d18',
      border: '1px solid rgba(255,255,255,0.08)',
      color: '#fff',
      borderRadius: '8px',
      padding: '12px 16px',
      width: '100%',
      fontSize: '16px',
      outline: 'none',
      transition: 'border-color 0.2s'
    },
    button: {
      backgroundColor: '#7C3AED',
      color: '#fff',
      width: '100%',
      height: '48px',
      borderRadius: '8px',
      fontSize: '16px',
      fontWeight: '600',
      cursor: loading ? 'not-allowed' : 'pointer',
      border: 'none',
      marginTop: '8px',
      opacity: loading ? 0.7 : 1,
      transition: 'background-color 0.2s'
    },
    link: {
      display: 'block',
      textAlign: 'center',
      color: '#8888aa',
      textDecoration: 'none',
      marginTop: '24px',
      fontSize: '14px'
    }
  }

  return (
    <div style={styles.container}>
      <div style={styles.title}>AXI0MA CORE</div>
      <div style={styles.decorator}></div>
      
      <div style={styles.card}>
        <form onSubmit={handleSubmit}>
          <div style={styles.formGroup}>
            <label style={styles.label}>Email</label>
            <input 
              type="email" 
              style={styles.input} 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onFocus={(e) => e.target.style.borderColor = '#7C3AED'}
              onBlur={(e) => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
              required
            />
          </div>
          
          <div style={styles.formGroup}>
            <label style={styles.label}>Contraseña</label>
            <input 
              type="password" 
              style={styles.input} 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onFocus={(e) => e.target.style.borderColor = '#7C3AED'}
              onBlur={(e) => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
              required
            />
          </div>
          
          <button type="submit" style={styles.button} disabled={loading}>
            {loading ? 'Cargando...' : 'Iniciar sesión'}
          </button>
        </form>
        
        <Link to="/register" style={styles.link}>
          ¿No tienes cuenta? Regístrate
        </Link>
      </div>
    </div>
  )
}
