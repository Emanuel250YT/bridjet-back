import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('registrations')
export class Registration {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  tokenId: string; // UUID for magic link

  @Column()
  email: string;

  // Encrypted private key data
  @Column('text')
  ciphertext: string;

  @Column('text')
  iv: string;

  @Column('text')
  tag: string;

  // Encrypted passphrase
  @Column('text')
  passEnc: string;

  @Column('text')
  iv2: string;

  @Column('text')
  tag2: string;

  @Column()
  expiresAt: Date;

  @Column({ default: false })
  used: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
