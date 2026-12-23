package spring

type Spring struct {
	Value    float64
	Velocity float64
	Tension  float64
	Friction float64
}

// Step pulls a value toward a target.
func (s *Spring) Step(to, dt float64) float64 {
	pull := (to - s.Value) * s.Tension
	drag := s.Velocity * s.Friction

	s.Velocity += (pull - drag) * dt
	s.Value += s.Velocity * dt

	return s.Value
}
