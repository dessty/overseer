import type { ProjectConfig } from '@reader/types'

export function Switcher({
  projects,
  current,
  onChange,
}: {
  projects: ProjectConfig[]
  current: string
  onChange: (projectId: string) => void
}) {
  return (
    <label className="project-field">
      <select
        aria-label="Project"
        value={current}
        onChange={(event) => onChange(event.target.value)}
      >
        {projects.map((project) => (
          <option key={project.id} value={project.id}>
            {project.name}
          </option>
        ))}
      </select>
    </label>
  )
}
