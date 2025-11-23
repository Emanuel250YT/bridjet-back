import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './user.entity';

@Entity('wallets')
export class Wallet {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @ManyToOne(() => User, user => user.wallets)
  @JoinColumn({ name: 'userId' })
  user: User;

  // Encrypted private key data
  @Column('text')
  ciphertext: string; // hex

  @Column('text')
  iv: string; // hex

  @Column('text')
  tag: string; // hex (GCM auth tag)

  // Encrypted passphrase (encrypted with SERVER_AES_KEY)
  @Column('text')
  passEnc: string; // hex

  @Column('text')
  iv2: string; // hex

  @Column('text')
  tag2: string; // hex

  // Smart Account address (ERC-4337)
  @Column({ nullable: true })
  smartAccountAddress: string;

  @Column({ default: false })
  deployed: boolean; // if smart account is deployed on-chain

  @CreateDateColumn()
  createdAt: Date;
}
